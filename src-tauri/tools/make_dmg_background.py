"""Draw the DMG installer background for AEM.

Renders at 2x and downsamples, so the text stays crisp at the 660x480 the
DMG window uses. Run from anywhere:

    python3 src-tauri/tools/make_dmg_background.py [output.png]

With no argument it overwrites src-tauri/images/dmg-background.png, the file
tauri.conf.json points at. Needs cairo (brew install cairo) and the DejaVu
fonts (brew install --cask font-dejavu): without them cairo silently picks
another font, and the text no longer fits where it was laid out.
"""
import sys
from pathlib import Path

import cairocffi as cairo

DEFAULT_OUT = Path(__file__).resolve().parent.parent / "images" / "dmg-background.png"

W, H = 660, 480
S = 2                      # supersample factor
ICON_Y = 170               # must match appPosition.y / applicationFolderPosition.y
APP_X, FOLDER_X = 180, 480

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


surface = cairo.ImageSurface(cairo.FORMAT_ARGB32, W * S, H * S)
ctx = cairo.Context(surface)
ctx.scale(S, S)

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

# The macOS quarantine note.
CARD_X, CARD_Y, CARD_W, CARD_H = 40, 272, W - 80, 170
rounded(ctx, CARD_X, CARD_Y, CARD_W, CARD_H, 14)
ctx.set_source_rgb(*CARD)
ctx.fill_preserve()
ctx.set_source_rgb(0.84, 0.85, 0.87)
ctx.set_line_width(1)
ctx.stroke()

text(ctx, "One more step", CARD_X + 26, CARD_Y + 36, 16, INK, bold=True)
text(ctx, "AEM is not signed by Apple yet, so macOS will say it is damaged.",
     CARD_X + 26, CARD_Y + 59, 12.5, MUTED)
text(ctx, "It is not. After dragging, open Terminal and run this once:",
     CARD_X + 26, CARD_Y + 78, 12.5, MUTED)

# The command, in a box that reads as copyable even though it is a picture.
CMD_X, CMD_Y, CMD_W, CMD_H = CARD_X + 26, CARD_Y + 92, CARD_W - 52, 38
rounded(ctx, CMD_X, CMD_Y, CMD_W, CMD_H, 8)
ctx.set_source_rgb(*CODE_BG)
ctx.fill()
text(ctx, "xattr -cr /Applications/aem.app", CMD_X + CMD_W / 2, CMD_Y + 25,
     14, CODE_FG, mono=True, center=True)

text(ctx, "Details: github.com/ZyenxD/aem#installing",
     CARD_X + 26, CARD_Y + 152, 11.5, MUTED)

# Downsample to the real window size.
out = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
octx = cairo.Context(out)
octx.scale(1 / S, 1 / S)
octx.set_source_surface(surface, 0, 0)
octx.get_source().set_filter(cairo.FILTER_BEST)
octx.paint()
out_path = Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_OUT
out.write_to_png(str(out_path))
print(f"wrote {out_path} ({W}x{H})")
