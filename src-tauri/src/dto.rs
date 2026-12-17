use serde::{Deserialize, Serialize};

use engine::avd::profiles::DeviceProfile;
use engine::avd::Avd;
use engine::host::HostInfo;
use engine::process::RunningEmulator;
use engine::repository::{Catalog, RemotePackage};
use engine::sdk_layout::SdkLayout;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DeviceDto {
    pub name: String,
    pub display_name: String,
    pub api_level: Option<u32>,
    pub android_name: Option<String>,
    pub abi: Option<String>,
    pub tag: Option<String>,
    pub ram_mb: Option<u32>,
    pub heap_mb: Option<u32>,
    pub storage_mb: Option<u32>,
    pub cores: Option<u32>,
    pub sdcard_mb: Option<u32>,
    pub gpu_mode: Option<String>,
    pub network_speed: Option<String>,
    pub network_latency: Option<String>,
    pub cold_boot: bool,
    pub density: Option<u32>,
    pub width: Option<u32>,
    pub height: Option<u32>,
    pub play_store: bool,
    pub running: bool,
    pub booted: bool,
    pub serial: Option<String>,
}

impl DeviceDto {
    pub fn from_avd(avd: &Avd, running: Option<&RunningEmulator>) -> DeviceDto {
        let resolution = avd.resolution();
        DeviceDto {
            name: avd.name.clone(),
            display_name: avd.display_name(),
            api_level: avd.api_level(),
            android_name: avd
                .api_level()
                .map(|a| engine::repository::android_version_name(a).to_string()),
            abi: avd.abi().map(|s| s.to_string()),
            tag: avd.config.get("tag.display").map(|s| s.to_string()),
            ram_mb: avd.ram_mb(),
            // get_size_mb reads 2048, 2048M and 2G alike, so Android Studio devices fill in too.
            heap_mb: avd.config.get_size_mb("vm.heapSize"),
            storage_mb: avd.config.get_size_mb("disk.dataPartition.size"),
            cores: avd.config.get_u32("hw.cpu.ncore"),
            sdcard_mb: avd.config.get_size_mb("sdcard.size"),
            gpu_mode: avd.config.get("hw.gpu.mode").map(str::to_string),
            network_speed: avd.config.get("runtime.network.speed").map(str::to_string),
            network_latency: avd
                .config
                .get("runtime.network.latency")
                .map(str::to_string),
            cold_boot: avd.config.get("fastboot.forceColdBoot") == Some("yes"),
            density: avd.config.get_u32("hw.lcd.density"),
            width: resolution.map(|r| r.0),
            height: resolution.map(|r| r.1),
            play_store: avd.config.get("PlayStore.enabled") == Some("true"),
            running: running.is_some(),
            booted: running.map(|r| r.booted).unwrap_or(false),
            serial: running.map(|r| r.serial.clone()),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ImageDto {
    pub package_path: String,
    pub api_level: Option<u32>,
    pub android_name: String,
    pub tag_id: Option<String>,
    pub tag_label: Option<String>,
    pub size_mb: u64,
    pub installed: bool,
    pub recommended: bool,
}

impl ImageDto {
    pub fn from_package(
        pkg: &RemotePackage,
        host: &HostInfo,
        installed: bool,
        recommended: bool,
    ) -> ImageDto {
        ImageDto {
            package_path: pkg.path.clone(),
            api_level: pkg.api_level,
            android_name: pkg
                .api_level
                .map(|a| engine::repository::android_version_name(a).to_string())
                .unwrap_or_else(|| pkg.display_name.clone()),
            tag_id: pkg.tag_id.clone(),
            tag_label: pkg.tag_display.clone(),
            size_mb: pkg
                .archive_for(host)
                .map(|a| a.size_bytes / 1_048_576)
                .unwrap_or(0),
            installed,
            recommended,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ProfileDto {
    pub id: String,
    pub label: String,
    pub width: u32,
    pub height: u32,
    pub ram_mb: u32,
    pub heap_mb: u32,
    pub storage_mb: u32,
    pub cores: u32,
}

impl From<&DeviceProfile> for ProfileDto {
    fn from(p: &DeviceProfile) -> ProfileDto {
        ProfileDto {
            id: p.id.clone(),
            label: p.label.clone(),
            width: p.width,
            height: p.height,
            ram_mb: p.ram_mb,
            heap_mb: p.heap_mb,
            storage_mb: p.storage_mb,
            cores: p.cores,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LicenseDto {
    pub id: String,
    pub text: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SetupStatusDto {
    pub sdk_root: String,
    pub managed_by_us: bool,
    pub has_emulator: bool,
    pub has_adb: bool,
    pub installed_image_count: usize,
    pub abi_label: String,
    pub os_label: String,
    pub free_disk_gb: Option<u64>,
    pub ready: bool,
    /// Shown on the setup screen for platforms we have not tested.
    pub platform_warning: Option<String>,
    /// Host limits, so device settings can warn about over-allocating.
    pub total_ram_mb: u64,
    pub cpu_cores: u32,
}

impl SetupStatusDto {
    pub fn build(sdk: &SdkLayout, host: &HostInfo) -> SetupStatusDto {
        let has_emulator = sdk.emulator_bin().is_some();
        let has_adb = sdk.adb_bin().is_some();
        let images = sdk.installed_images().len();
        SetupStatusDto {
            sdk_root: sdk.root.display().to_string(),
            managed_by_us: sdk.managed_by_us,
            has_emulator,
            has_adb,
            installed_image_count: images,
            abi_label: engine::repository::abi_label(host.preferred_abi).to_string(),
            os_label: format!("{:?}", host.os),
            free_disk_gb: engine::host::free_disk_bytes(&sdk.root).map(|b| b / 1_073_741_824),
            ready: has_emulator && has_adb && images > 0,
            platform_warning: platform_warning(host),
            total_ram_mb: host.total_ram_bytes / 1_048_576,
            cpu_cores: host.cpu_cores,
        }
    }
}

/// Windows on ARM is untested: say so rather than let it fail confusingly.
pub fn platform_warning(host: &HostInfo) -> Option<String> {
    use engine::host::{HostArch, HostOs};
    (host.os == HostOs::Windows && host.arch == HostArch::Aarch64).then(|| {
        "Windows on ARM has not been tested yet. Things may not work; please report what happens."
            .to_string()
    })
}

/// Build the image list the "create device" screen shows.
pub fn image_list(catalog: &Catalog, sdk: &SdkLayout, host: &HostInfo) -> Vec<ImageDto> {
    let installed = sdk.installed_images();
    let mut out = Vec::new();
    for (index, pkg) in catalog.system_images(host).into_iter().enumerate() {
        let is_installed = installed.iter().any(|i| i.package_path == pkg.path);
        let recommended = index == 0 || pkg.tag_id.as_deref() == Some("google_apis_playstore");
        out.push(ImageDto::from_package(pkg, host, is_installed, recommended));
    }
    out
}
/// Payload of the `install-progress` event.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct InstallProgressDto {
    /// Which package is being worked on right now.
    pub package_path: String,
    pub label: String,
    /// 1-based position in the queue, and its length.
    pub index: usize,
    pub total: usize,
    /// "downloading" | "verifying" | "unpacking" | "finished"
    pub stage: String,
    pub done_bytes: u64,
    pub total_bytes: u64,
    /// 0-100 for the current package.
    pub percent: u8,
}

/// Payload of the `install-finished` event.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct InstallFinishedDto {
    pub ok: bool,
    /// true when the user pressed Cancel; not an error.
    pub cancelled: bool,
    pub error: Option<String>,
}

/// Result of the disk-space preflight before a download.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SpaceCheckDto {
    pub needed_mb: u64,
    pub available_mb: Option<u64>,
    pub enough: bool,
}

#[cfg(test)]
mod tests {
    use super::*;
    use engine::host::{Abi, HostArch, HostOs};

    fn host(os: HostOs, arch: HostArch) -> HostInfo {
        HostInfo {
            os,
            arch,
            preferred_abi: Abi::Arm64V8a,
            total_ram_bytes: 0,
            cpu_cores: 8,
        }
    }

    #[test]
    fn warns_only_on_windows_arm() {
        assert!(platform_warning(&host(HostOs::Windows, HostArch::Aarch64)).is_some());
        assert!(platform_warning(&host(HostOs::Windows, HostArch::X64)).is_none());
        assert!(platform_warning(&host(HostOs::MacOs, HostArch::Aarch64)).is_none());
    }
}
