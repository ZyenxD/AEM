"""Draw the DMG installer background for AEM.

Finder draws a DMG window's background from a single file, so a plain 660x480
PNG is stretched to double size on a Retina screen and looks blurry. This
draws the picture natively at both 1x (660x480) and 2x (1320x960) and packs
the two into one TIFF with `tiffutil -cathidpicheck`: Finder then picks the
right one for each screen. Run from anywhere (macOS only, for tiffutil):

    python3 src-tauri/tools/make_dmg_background.py [output.tiff]

With no argument it overwrites src-tauri/images/dmg-background.tiff, the file
tauri.conf.json points at. Needs cairo (brew install cairo) and the DejaVu
fonts (brew install --cask font-dejavu): without them cairo silently picks
another font, and the text no longer fits where it was laid out.
"""
import json
import subprocess
import sys
import tempfile
from pathlib import Path

import cairocffi as cairo

SRC_TAURI = Path(__file__).resolve().parent.parent
DEFAULT_OUT = SRC_TAURI / "images" / "dmg-background.tiff"

# Positions come from the same files the DMG is built from, so the picture and
# the icons Finder draws on top of it cannot drift apart.
_conf = json.loads((SRC_TAURI / "tauri.conf.json").read_text())
_dmg = _conf["bundle"]["macOS"]["dmg"]
# The bundle is <productName>.app: read it, so a rename cannot leave the
# picture telling people to run a command against a path that doesn't exist.
APP_NAME = _conf["productName"]
_extras = json.loads((SRC_TAURI / "dmg" / "extras.json").read_text())
W, H = _dmg["windowSize"]["width"], _dmg["windowSize"]["height"]
ICON_Y = _dmg["appPosition"]["y"]
APP_X = _dmg["appPosition"]["x"]
FOLDER_X = _dmg["applicationFolderPosition"]["x"]
FILE_X, FILE_Y = _extras["textFile"]["x"], _extras["textFile"]["y"]

INK = (0.11, 0.12, 0.14)
MUTED = (0.42, 0.44, 0.48)
ACCENT = (0.18, 0.45, 0.85)
CARD = (0.94, 0.945, 0.96)
CODE_BG = (0.16, 0.17, 0.20)
CODE_FG = (0.98, 0.98, 0.99)


def rounded(ctx, x, y, w, h, r):
    ctx.new_sub_path()
    ctx.arc(x + w - r, y + r, r, -1.5708, 0)
    ctx.arc(x + w - r, y + h - r, r, 0, 1.5708)
    ctx.arc(x + r, y + h - r, r, 1.5708, 3.1416)
    ctx.arc(x + r, y + r, r, 3.1416, 4.7124)
    ctx.close_path()


def text(ctx, s, x, y, size, rgb, bold=False, mono=False, center=False):
    ctx.select_font_face(
        "DejaVu Sans Mono" if mono else "DejaVu Sans",
        cairo.FONT_SLANT_NORMAL,
        cairo.FONT_WEIGHT_BOLD if bold else cairo.FONT_WEIGHT_NORMAL,
    )
    ctx.set_font_size(size)
    if center:
        x -= ctx.text_extents(s)[4] / 2
    ctx.set_source_rgb(*rgb)
    ctx.move_to(x, y)
    ctx.show_text(s)
    return x


def draw(ctx):
    """Everything in window points: the caller's scale picks the resolution."""
    # Background: a very soft vertical wash, light enough for dark text.
    grad = cairo.LinearGradient(0, 0, 0, H)
    grad.add_color_stop_rgb(0, 0.988, 0.988, 0.992)
    grad.add_color_stop_rgb(1, 0.925, 0.933, 0.945)
    ctx.set_source(grad)
    ctx.paint()

    # Heading
    text(ctx, "Install AEM", W / 2, 56, 25, INK, bold=True, center=True)
    text(ctx, "Drag the app onto the Applications folder", W / 2, 80, 13, MUTED, center=True)

    # Arrow between the two icon slots, clear of both.
    ctx.set_source_rgb(*ACCENT)
    ctx.set_line_width(3)
    ctx.set_line_cap(cairo.LINE_CAP_ROUND)
    ax0, ax1 = APP_X + 78, FOLDER_X - 86
    ctx.move_to(ax0, ICON_Y)
    ctx.line_to(ax1, ICON_Y)
    ctx.stroke()
    ctx.move_to(ax1 + 10, ICON_Y)
    ctx.line_to(ax1 - 9, ICON_Y - 9)
    ctx.line_to(ax1 - 9, ICON_Y + 9)
    ctx.close_path()
    ctx.fill()

    # The macOS quarantine note. Text on the left; on the right, an empty
    # space where Finder draws the "Copy the command" file icon (FILE_X, FILE_Y),
    # since a background picture cannot hold text anyone can copy.
    CARD_X, CARD_Y, CARD_W, CARD_H = 40, 278, W - 80, H - 278 - 22
    rounded(ctx, CARD_X, CARD_Y, CARD_W, CARD_H, 14)
    ctx.set_source_rgb(*CARD)
    ctx.fill_preserve()
    ctx.set_source_rgb(0.84, 0.85, 0.87)
    ctx.set_line_width(1)
    ctx.stroke()

    LX = CARD_X + 26
    COL_W = FILE_X - 82 - LX          # left column ends well clear of the icon
    text(ctx, "One more step", LX, CARD_Y + 38, 16, INK, bold=True)
    text(ctx, "macOS will say AEM is damaged. It is not:", LX, CARD_Y + 64, 12.5, MUTED)
    text(ctx, "it just isn't signed by Apple yet.", LX, CARD_Y + 82, 12.5, MUTED)
    text(ctx, "After dragging, run this once in Terminal:", LX, CARD_Y + 108, 12.5, MUTED)

    CMD_Y, CMD_H = CARD_Y + 120, 38
    rounded(ctx, LX, CMD_Y, COL_W, CMD_H, 8)
    ctx.set_source_rgb(*CODE_BG)
    ctx.fill()
    text(ctx, f"xattr -cr /Applications/{APP_NAME}.app", LX + COL_W / 2, CMD_Y + 25,
         14, CODE_FG, mono=True, center=True)

    # Point at the file: this is the line that tells people they need not type.
    hint = "To copy it, open the file on the right"
    text(ctx, hint, LX, CMD_Y + CMD_H + 26, 12.5, ACCENT, bold=True)
    ctx.set_source_rgb(*ACCENT)
    ctx.select_font_face("DejaVu Sans", cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD)
    ctx.set_font_size(12.5)
    hx = LX + ctx.text_extents(hint)[4] + 10
    hy = CMD_Y + CMD_H + 22
    ctx.set_line_width(2)
    ctx.move_to(hx, hy)
    ctx.line_to(FILE_X - 72, hy)
    ctx.stroke()
    ctx.move_to(FILE_X - 66, hy)
    ctx.line_to(FILE_X - 74, hy - 5)
    ctx.line_to(FILE_X - 74, hy + 5)
    ctx.close_path()
    ctx.fill()


def render(scale):
    surface = cairo.ImageSurface(cairo.FORMAT_ARGB32, W * scale, H * scale)
    ctx = cairo.Context(surface)
    ctx.scale(scale, scale)
    draw(ctx)
    return surface


out_path = Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_OUT
with tempfile.TemporaryDirectory() as tmp:
    one_x, two_x = Path(tmp) / "bg.png", Path(tmp) / "bg@2x.png"
    render(1).write_to_png(str(one_x))
    render(2).write_to_png(str(two_x))
    subprocess.run(
        ["tiffutil", "-cathidpicheck", str(one_x), str(two_x), "-out", str(out_path)],
        check=True,
    )
print(f"wrote {out_path} ({W}x{H} and {W * 2}x{H * 2})")
