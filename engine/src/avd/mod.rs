pub mod config_ini;
pub mod profiles;

use std::fs;
use std::path::{Path, PathBuf};

use serde::{Deserialize, Serialize};

use crate::error::{EngineError, Result, io};
use crate::sdk_layout::{InstalledImage, SdkLayout, ini_path};
use config_ini::IniFile;
use profiles::DeviceProfile;

/// One virtual device on disk.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Avd {
    pub name: String,
    /// The `<name>.avd` folder.
    pub dir: PathBuf,
    pub config: IniFile,
}

impl Avd {
    pub fn display_name(&self) -> String {
        self.config
            .get("avd.ini.displayname")
            .unwrap_or(&self.name)
            .to_string()
    }
    pub fn api_level(&self) -> Option<u32> {
        self.config
            .get("image.sysdir.1")?
            .split('/')
            .find_map(|s| s.strip_prefix("android-"))
            .and_then(|s| s.parse().ok())
    }
    pub fn abi(&self) -> Option<&str> {
        self.config.get("abi.type")
    }
    pub fn ram_mb(&self) -> Option<u32> {
        self.config.get_size_mb("hw.ramSize")
    }
    pub fn resolution(&self) -> Option<(u32, u32)> {
        Some((
            self.config.get_u32("hw.lcd.width")?,
            self.config.get_u32("hw.lcd.height")?,
        ))
    }
    pub fn config_path(&self) -> PathBuf {
        self.dir.join("config.ini")
    }
}

/// Fields the user may change after creation. `None` means "leave this alone".
///
/// camelCase on the wire, like every DTO the UI sees.
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AvdPatch {
    pub display_name: Option<String>,
    pub ram_mb: Option<u32>,
    pub heap_mb: Option<u32>,
    pub storage_mb: Option<u32>,
    pub width: Option<u32>,
    pub height: Option<u32>,
    pub density: Option<u32>,
    pub cores: Option<u32>,
    pub sdcard_mb: Option<u32>,
    /// auto | host | swiftshader_indirect | off
    pub gpu_mode: Option<String>,
    /// full | lte | hsdpa | umts | edge | gprs | gsm
    pub network_speed: Option<String>,
    /// none | umts | edge | gprs
    pub network_latency: Option<String>,
    pub cold_boot: Option<bool>,
}

/// Every AVD in the given avd home folder.
pub fn list(avd_home: &Path) -> Result<Vec<Avd>> {
    let mut out = Vec::new();
    let Ok(entries) = fs::read_dir(avd_home) else {
        return Ok(out); // no folder yet simply means no devices
    };

    for entry in entries.flatten() {
        let path = entry.path();
        if path.extension().and_then(|e| e.to_str()) != Some("ini") || !path.is_file() {
            continue;
        }
        let name = path
            .file_stem()
            .map(|s| s.to_string_lossy().to_string())
            .unwrap_or_default();

        let pointer = IniFile::read(&path)?;
        let dir = pointer
            .get("path")
            .map(PathBuf::from)
            .unwrap_or_else(|| avd_home.join(format!("{name}.avd")));

        let config_path = dir.join("config.ini");
        if !config_path.exists() {
            continue; // stale pointer
        }
        out.push(Avd {
            name,
            dir,
            config: IniFile::read(&config_path)?,
        });
    }
    out.sort_by_key(|a| a.name.to_lowercase());
    Ok(out)
}

pub fn find(avd_home: &Path, name: &str) -> Result<Avd> {
    list(avd_home)?
        .into_iter()
        .find(|a| a.name == name)
        .ok_or_else(|| EngineError::NotFound(format!("device {name}")))
}

/// AVD names may only contain letters, digits, dots, dashes and underscores.
pub fn sanitize_name(input: &str) -> String {
    let cleaned: String = input
        .trim()
        .chars()
        .map(|c| {
            if c.is_ascii_alphanumeric() || c == '.' || c == '-' || c == '_' {
                c
            } else {
                '_'
            }
        })
        .collect();
    if cleaned.is_empty() {
        "Device".to_string()
    } else {
        cleaned
    }
}

/// Create a new virtual device: writes `<name>.ini` and `<name>.avd/config.ini`.
pub fn create(
    avd_home: &Path,
    sdk: &SdkLayout,
    display_name: &str,
    profile: &DeviceProfile,
    image: &InstalledImage,
) -> Result<Avd> {
    let name = sanitize_name(display_name);
    let dir = avd_home.join(format!("{name}.avd"));
    if dir.exists() {
        return Err(EngineError::InvalidConfig(format!(
            "a device named {name} already exists"
        )));
    }
    fs::create_dir_all(&dir).map_err(|e| io(&dir, e))?;

    let play_store = image.tag == "google_apis_playstore";

    let mut config = IniFile::default();
    config
        .set("AvdId", name.clone())
        .set("avd.ini.displayname", display_name.trim())
        .set("avd.ini.encoding", "UTF-8")
        .set("abi.type", image.abi.clone())
        .set("tag.id", image.tag.clone())
        .set("tag.display", friendly_tag(&image.tag))
        .set("image.sysdir.1", image.sysdir_relative())
        .set(
            "hw.cpu.arch",
            if image.abi.starts_with("arm") {
                "arm64"
            } else {
                "x86_64"
            },
        )
        .set("hw.ramSize", profile.ram_mb.to_string())
        .set("hw.cpu.ncore", profile.cores.to_string())
        .set("vm.heapSize", profile.heap_mb.to_string())
        .set(
            "disk.dataPartition.size",
            format!("{}M", profile.storage_mb),
        )
        .set("hw.lcd.width", profile.width.to_string())
        .set("hw.lcd.height", profile.height.to_string())
        .set("hw.lcd.density", profile.density.to_string())
        .set("hw.device.name", profile.device_name.clone())
        .set("hw.device.manufacturer", profile.manufacturer.clone())
        .set("hw.gpu.enabled", "yes")
        .set("hw.gpu.mode", "auto")
        .set("hw.keyboard", "yes")
        .set("hw.audioInput", "yes")
        .set("hw.camera.back", "virtualscene")
        .set("hw.camera.front", "emulated")
        .set("hw.sdCard", "yes")
        .set("sdcard.size", "512M")
        .set("fastboot.forceColdBoot", "no")
        .set("runtime.network.latency", "none")
        .set("runtime.network.speed", "full")
        .set(
            "PlayStore.enabled",
            if play_store { "true" } else { "false" },
        );

    config.write(&dir.join("config.ini"))?;

    let mut pointer = IniFile::default();
    pointer
        .set("avd.ini.encoding", "UTF-8")
        .set("path", ini_path(&dir))
        .set("path.rel", format!("avd/{name}.avd"))
        .set("target", format!("android-{}", image.api_level));
    pointer.write(&avd_home.join(format!("{name}.ini")))?;

    let _ = sdk; // reserved: skins and hardware profiles come from the SDK in Phase 3

    Ok(Avd { name, dir, config })
}

/// Change settings of an existing device, keeping every other key untouched.
///
/// When RAM, cores or the data partition actually change, the saved quickboot
/// snapshot is dropped (see [`drop_snapshots`]) so the next start is a clean
/// cold boot instead of a failed restore.
pub fn update(avd: &mut Avd, patch: AvdPatch) -> Result<()> {
    validate(avd, &patch)?;

    // Compare before writing: re-sending an unchanged value must not cost a cold boot.
    let hardware_changed = differs(patch.ram_mb, avd.config.get_size_mb("hw.ramSize"))
        || differs(patch.cores, avd.config.get_u32("hw.cpu.ncore"))
        || differs(
            patch.storage_mb,
            avd.config.get_size_mb("disk.dataPartition.size"),
        );

    if let Some(v) = patch.display_name.as_deref() {
        avd.config.set("avd.ini.displayname", v.trim());
    }
    if let Some(v) = patch.ram_mb {
        avd.config.set("hw.ramSize", v.to_string());
    }
    if let Some(v) = patch.heap_mb {
        avd.config.set("vm.heapSize", v.to_string());
    }
    if let Some(v) = patch.storage_mb {
        avd.config.set("disk.dataPartition.size", format!("{v}M"));
    }
    if let Some(v) = patch.width {
        avd.config.set("hw.lcd.width", v.to_string());
    }
    if let Some(v) = patch.height {
        avd.config.set("hw.lcd.height", v.to_string());
    }
    if let Some(v) = patch.density {
        avd.config.set("hw.lcd.density", v.to_string());
    }
    if let Some(v) = patch.cores {
        avd.config.set("hw.cpu.ncore", v.to_string());
    }
    if let Some(v) = patch.sdcard_mb {
        avd.config.set("sdcard.size", format!("{v}M"));
    }
    if let Some(v) = patch.gpu_mode.as_deref() {
        // Mode and enabled move together: "off" with enabled=yes renders nothing.
        avd.config.set("hw.gpu.mode", v);
        avd.config
            .set("hw.gpu.enabled", if v == "off" { "no" } else { "yes" });
    }
    if let Some(v) = patch.network_speed.as_deref() {
        avd.config.set("runtime.network.speed", v);
    }
    if let Some(v) = patch.network_latency.as_deref() {
        avd.config.set("runtime.network.latency", v);
    }
    if let Some(v) = patch.cold_boot {
        avd.config
            .set("fastboot.forceColdBoot", if v { "yes" } else { "no" });
    }

    // RAM, cores and disk size are baked into a saved snapshot.
    if hardware_changed {
        drop_snapshots(avd)?;
    }

    let path = avd.config_path();
    avd.config.write(&path)
}

fn differs(new: Option<u32>, current: Option<u32>) -> bool {
    matches!(new, Some(v) if Some(v) != current)
}

/// Refuse values that would leave a device that cannot start.
fn validate(avd: &Avd, patch: &AvdPatch) -> Result<()> {
    let bad = |msg: &str| Err(EngineError::InvalidConfig(msg.to_string()));

    if patch.ram_mb.is_some_and(|v| v < 512) {
        return bad("memory must be at least 512 MB");
    }
    if patch.cores == Some(0) {
        return bad("a device needs at least one processor core");
    }
    if patch.storage_mb.is_some_and(|v| v < 1024) {
        return bad("storage must be at least 1024 MB");
    }
    let one_of = |value: Option<&str>, allowed: &[&str], what: &str| -> Result<()> {
        match value {
            Some(v) if !allowed.contains(&v) => bad(&format!("unknown {what}: {v}")),
            _ => Ok(()),
        }
    };
    one_of(
        patch.gpu_mode.as_deref(),
        &["auto", "host", "swiftshader_indirect", "off", "guest"],
        "graphics mode",
    )?;
    one_of(
        patch.network_speed.as_deref(),
        &["full", "lte", "hsdpa", "umts", "edge", "gprs", "gsm"],
        "network speed",
    )?;
    one_of(
        patch.network_latency.as_deref(),
        &["none", "umts", "edge", "gprs"],
        "network latency",
    )?;

    // The emulator never shrinks an existing data image, and a partition
    // smaller than its image will not boot. Growing is always safe.
    if let (Some(new), Some(current)) = (
        patch.storage_mb,
        avd.config.get_size_mb("disk.dataPartition.size"),
    ) {
        let has_userdata = ["userdata-qemu.img", "userdata-qemu.img.qcow2"]
            .iter()
            .any(|f| avd.dir.join(f).exists());
        if new < current && has_userdata {
            return bad("storage can only be increased once a device has been started");
        }
    }
    Ok(())
}

/// Remove the device folder and its pointer file.
pub fn delete(avd_home: &Path, avd: &Avd) -> Result<()> {
    if avd.dir.exists() {
        fs::remove_dir_all(&avd.dir).map_err(|e| io(&avd.dir, e))?;
    }
    let pointer = avd_home.join(format!("{}.ini", avd.name));
    if pointer.exists() {
        fs::remove_file(&pointer).map_err(|e| io(&pointer, e))?;
    }
    Ok(())
}

/// Delete saved snapshots, keeping user data.
///
/// A quickboot snapshot encodes the virtual machine it was taken on. After a
/// change to RAM, cores or the data partition it can no longer be restored, so
/// it is removed and the device cold-boots once instead.
pub fn drop_snapshots(avd: &Avd) -> Result<()> {
    let snapshots = avd.dir.join("snapshots");
    if snapshots.exists() {
        fs::remove_dir_all(&snapshots).map_err(|e| io(&snapshots, e))?;
    }
    Ok(())
}

/// Delete the user data so the device boots as if it were new.
pub fn wipe_data(avd: &Avd) -> Result<()> {
    for name in ["userdata-qemu.img", "userdata-qemu.img.qcow2", "cache.img"] {
        let f = avd.dir.join(name);
        if f.exists() {
            fs::remove_file(&f).map_err(|e| io(&f, e))?;
        }
    }
    drop_snapshots(avd)
}

fn friendly_tag(tag: &str) -> &'static str {
    match tag {
        "google_apis_playstore" => "Google Play",
        "google_apis" => "Google APIs",
        "android-tv" => "Android TV",
        "default" => "Default Android System Image",
        _ => "System Image",
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn fake_image() -> InstalledImage {
        InstalledImage {
            package_path: "system-images;android-35;google_apis_playstore;arm64-v8a".into(),
            api_level: 35,
            tag: "google_apis_playstore".into(),
            abi: "arm64-v8a".into(),
            dir: PathBuf::from("/tmp/sdk/system-images/android-35/google_apis_playstore/arm64-v8a"),
        }
    }

    #[test]
    fn create_list_update_delete_round_trip() {
        let home = std::env::temp_dir().join("avdhub-avd-home");
        fs::remove_dir_all(&home).ok();
        fs::create_dir_all(&home).unwrap();
        let sdk = SdkLayout::new("/tmp/sdk", true);

        let created = create(
            &home,
            &sdk,
            "My Pixel 8",
            &profiles::default_profile(),
            &fake_image(),
        )
        .unwrap();
        assert_eq!(created.name, "My_Pixel_8");
        assert_eq!(created.display_name(), "My Pixel 8");
        assert_eq!(created.config.get("PlayStore.enabled"), Some("true"));

        let devices = list(&home).unwrap();
        assert_eq!(devices.len(), 1);
        let mut found = devices.into_iter().next().unwrap();
        assert_eq!(found.api_level(), Some(35));
        assert_eq!(found.abi(), Some("arm64-v8a"));
        assert_eq!(found.ram_mb(), Some(2048));

        update(
            &mut found,
            AvdPatch {
                ram_mb: Some(4096),
                ..Default::default()
            },
        )
        .unwrap();
        let reread = find(&home, "My_Pixel_8").unwrap();
        assert_eq!(reread.ram_mb(), Some(4096));
        // untouched keys survive
        assert_eq!(reread.config.get("hw.keyboard"), Some("yes"));

        delete(&home, &reread).unwrap();
        assert!(list(&home).unwrap().is_empty());
        fs::remove_dir_all(&home).ok();
    }

    #[test]
    fn paths_with_spaces_are_written_unquoted_with_forward_slashes() {
        // A Windows user named "John Smith" gets a home folder with a space in it.
        let home = std::env::temp_dir().join("avdhub spaced home/.android/avd");
        fs::remove_dir_all(&home).ok();
        fs::create_dir_all(&home).unwrap();
        let sdk = SdkLayout::new("/tmp/sdk", true);

        let avd = create(
            &home,
            &sdk,
            "Spaced Device",
            &profiles::default_profile(),
            &fake_image(),
        )
        .unwrap();

        let pointer = config_ini::IniFile::read(&home.join("Spaced_Device.ini")).unwrap();
        let path = pointer.get("path").unwrap();
        assert!(path.contains("avdhub spaced home"));
        assert!(!path.contains('\\') && !path.contains('"'));
        assert_eq!(
            avd.config.get("image.sysdir.1"),
            Some("system-images/android-35/google_apis_playstore/arm64-v8a/")
        );
        // The pointer must lead back to the same device.
        assert_eq!(find(&home, "Spaced_Device").unwrap().dir, avd.dir);

        fs::remove_dir_all(std::env::temp_dir().join("avdhub spaced home")).ok();
    }

    /// A fresh avd home under the temp dir, with one device created in it.
    fn fresh(dir: &str, display_name: &str) -> (PathBuf, Avd) {
        let home = std::env::temp_dir().join(dir);
        fs::remove_dir_all(&home).ok();
        fs::create_dir_all(&home).unwrap();
        let sdk = SdkLayout::new("/tmp/sdk", true);
        let avd = create(
            &home,
            &sdk,
            display_name,
            &profiles::default_profile(),
            &fake_image(),
        )
        .unwrap();
        (home, avd)
    }

    #[test]
    fn create_writes_the_profile_core_count() {
        let (home, avd) = fresh("avdhub-create-cores", "Cores Test");
        assert_eq!(avd.config.get("hw.cpu.ncore"), Some("4"));
        fs::remove_dir_all(&home).ok();
    }

    #[test]
    fn patch_writes_the_new_hardware_keys() {
        let (home, mut avd) = fresh("avdhub-patch-hw", "Settings Test");

        update(
            &mut avd,
            AvdPatch {
                cores: Some(6),
                sdcard_mb: Some(2048),
                gpu_mode: Some("swiftshader_indirect".into()),
                network_speed: Some("lte".into()),
                network_latency: Some("umts".into()),
                cold_boot: Some(true),
                ..Default::default()
            },
        )
        .unwrap();

        let reread = find(&home, "Settings_Test").unwrap();
        assert_eq!(reread.config.get("hw.cpu.ncore"), Some("6"));
        assert_eq!(reread.config.get("sdcard.size"), Some("2048M"));
        assert_eq!(
            reread.config.get("hw.gpu.mode"),
            Some("swiftshader_indirect")
        );
        assert_eq!(reread.config.get("hw.gpu.enabled"), Some("yes"));
        assert_eq!(reread.config.get("runtime.network.speed"), Some("lte"));
        assert_eq!(reread.config.get("runtime.network.latency"), Some("umts"));
        assert_eq!(reread.config.get("fastboot.forceColdBoot"), Some("yes"));
        // Untouched keys still survive, as always.
        assert_eq!(reread.config.get("hw.keyboard"), Some("yes"));

        fs::remove_dir_all(&home).ok();
    }

    #[test]
    fn gpu_off_also_disables_gpu() {
        let (home, mut avd) = fresh("avdhub-patch-gpu", "Gpu Test");
        update(
            &mut avd,
            AvdPatch {
                gpu_mode: Some("off".into()),
                ..Default::default()
            },
        )
        .unwrap();

        let reread = find(&home, "Gpu_Test").unwrap();
        assert_eq!(reread.config.get("hw.gpu.mode"), Some("off"));
        assert_eq!(reread.config.get("hw.gpu.enabled"), Some("no"));
        fs::remove_dir_all(&home).ok();
    }

    #[test]
    fn changing_ram_drops_snapshots_but_keeps_user_data() {
        let (home, mut avd) = fresh("avdhub-patch-snap", "Snap Test");
        fs::create_dir_all(avd.dir.join("snapshots/default_boot")).unwrap();
        fs::write(avd.dir.join("userdata-qemu.img"), b"user apps").unwrap();

        update(
            &mut avd,
            AvdPatch {
                ram_mb: Some(4096),
                ..Default::default()
            },
        )
        .unwrap();

        assert!(
            !avd.dir.join("snapshots").exists(),
            "a stale snapshot must go"
        );
        assert!(
            avd.dir.join("userdata-qemu.img").exists(),
            "user data must stay"
        );
        fs::remove_dir_all(&home).ok();
    }

    #[test]
    fn a_cosmetic_change_keeps_snapshots() {
        let (home, mut avd) = fresh("avdhub-patch-nosnap", "Keep Test");
        fs::create_dir_all(avd.dir.join("snapshots/default_boot")).unwrap();

        update(
            &mut avd,
            AvdPatch {
                display_name: Some("Renamed".into()),
                ..Default::default()
            },
        )
        .unwrap();

        assert!(
            avd.dir.join("snapshots").exists(),
            "renaming must not cost a cold boot"
        );
        fs::remove_dir_all(&home).ok();
    }

    #[test]
    fn resending_unchanged_hardware_keeps_snapshots() {
        let (home, mut avd) = fresh("avdhub-patch-same", "Same Test");
        fs::create_dir_all(avd.dir.join("snapshots/default_boot")).unwrap();
        let p = profiles::default_profile();

        update(
            &mut avd,
            AvdPatch {
                ram_mb: Some(p.ram_mb),
                cores: Some(p.cores),
                storage_mb: Some(p.storage_mb),
                ..Default::default()
            },
        )
        .unwrap();

        assert!(avd.dir.join("snapshots").exists());
        fs::remove_dir_all(&home).ok();
    }

    #[test]
    fn storage_cannot_shrink_once_the_device_has_data() {
        let (home, mut avd) = fresh("avdhub-patch-shrink", "Shrink Test");
        fs::write(avd.dir.join("userdata-qemu.img"), b"user apps").unwrap();

        let err = update(
            &mut avd,
            AvdPatch {
                storage_mb: Some(2048),
                ..Default::default()
            },
        );
        assert!(err.is_err());
        // Nothing was written.
        let reread = find(&home, "Shrink_Test").unwrap();
        assert_eq!(reread.config.get("disk.dataPartition.size"), Some("6144M"));

        // Growing is fine.
        update(
            &mut avd,
            AvdPatch {
                storage_mb: Some(8192),
                ..Default::default()
            },
        )
        .unwrap();
        fs::remove_dir_all(&home).ok();
    }

    #[test]
    fn storage_can_shrink_before_first_start() {
        let (home, mut avd) = fresh("avdhub-patch-shrink-new", "Shrink New");
        update(
            &mut avd,
            AvdPatch {
                storage_mb: Some(2048),
                ..Default::default()
            },
        )
        .unwrap();
        assert_eq!(avd.config.get("disk.dataPartition.size"), Some("2048M"));
        fs::remove_dir_all(&home).ok();
    }

    #[test]
    fn nonsense_values_are_refused() {
        let (home, mut avd) = fresh("avdhub-patch-bad", "Bad Test");
        let refused = |avd: &mut Avd, patch: AvdPatch| assert!(update(avd, patch).is_err());

        refused(
            &mut avd,
            AvdPatch {
                ram_mb: Some(0),
                ..Default::default()
            },
        );
        refused(
            &mut avd,
            AvdPatch {
                cores: Some(0),
                ..Default::default()
            },
        );
        refused(
            &mut avd,
            AvdPatch {
                storage_mb: Some(10),
                ..Default::default()
            },
        );
        refused(
            &mut avd,
            AvdPatch {
                gpu_mode: Some("rtx".into()),
                ..Default::default()
            },
        );
        refused(
            &mut avd,
            AvdPatch {
                network_speed: Some("5g".into()),
                ..Default::default()
            },
        );
        refused(
            &mut avd,
            AvdPatch {
                network_latency: Some("lots".into()),
                ..Default::default()
            },
        );
        fs::remove_dir_all(&home).ok();
    }

    #[test]
    fn patch_reads_camel_case_and_missing_fields_as_none() {
        let patch: AvdPatch =
            serde_json::from_str(r#"{"ramMb":3072,"cores":6,"gpuMode":"host"}"#).unwrap();
        assert_eq!(patch.ram_mb, Some(3072));
        assert_eq!(patch.cores, Some(6));
        assert_eq!(patch.gpu_mode.as_deref(), Some("host"));
        assert!(patch.storage_mb.is_none() && patch.display_name.is_none());
    }

    /// The real regression test: a device made elsewhere keeps the keys we do not model.
    #[test]
    fn editing_a_foreign_device_preserves_its_unmodelled_keys() {
        let home = std::env::temp_dir().join("avdhub-patch-foreign");
        fs::remove_dir_all(&home).ok();
        let dir = home.join("Studio_Device.avd");
        fs::create_dir_all(&dir).unwrap();
        fs::write(
            dir.join("config.ini"),
            "avd.ini.displayname=Studio Device\nhw.ramSize=2G\n\
             disk.dataPartition.size=6G\nskin.name=pixel_8\nshowDeviceFrame=yes\n",
        )
        .unwrap();
        fs::write(
            home.join("Studio_Device.ini"),
            format!("path={}\n", ini_path(&dir)),
        )
        .unwrap();

        let mut avd = find(&home, "Studio_Device").unwrap();
        assert_eq!(avd.ram_mb(), Some(2048));
        update(
            &mut avd,
            AvdPatch {
                cores: Some(2),
                ..Default::default()
            },
        )
        .unwrap();

        let reread = find(&home, "Studio_Device").unwrap();
        assert_eq!(reread.config.get("hw.cpu.ncore"), Some("2"));
        assert_eq!(reread.config.get("skin.name"), Some("pixel_8"));
        assert_eq!(reread.config.get("showDeviceFrame"), Some("yes"));
        // Untouched size keeps its original spelling.
        assert_eq!(reread.config.get("hw.ramSize"), Some("2G"));
        fs::remove_dir_all(&home).ok();
    }

    #[test]
    fn names_are_sanitised() {
        assert_eq!(sanitize_name("My Pixel 8!"), "My_Pixel_8_");
        assert_eq!(sanitize_name("   "), "Device");
    }
}
