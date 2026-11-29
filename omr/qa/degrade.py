"""Turn clean rendered pages into realistic 'phone photo' and 'scan' variants."""
import sys
from pathlib import Path

import cv2
import numpy as np


def _rng(seed):
    return np.random.default_rng(seed)


def scan(img, seed=0):
    r = _rng(seed)
    h, w = img.shape[:2]
    # 200 dpi-ish downsample, slight skew, speckle noise
    img = cv2.resize(img, (int(w * 0.66), int(h * 0.66)), interpolation=cv2.INTER_AREA)
    h, w = img.shape[:2]
    M = cv2.getRotationMatrix2D((w / 2, h / 2), r.uniform(-1.2, 1.2), 1.0)
    img = cv2.warpAffine(img, M, (w, h), borderValue=(255, 255, 255))
    noise = r.normal(0, 8, img.shape)
    img = np.clip(img.astype(np.float32) * 0.97 + 5 + noise, 0, 255).astype(np.uint8)
    return img


def photo(img, seed=0):
    r = _rng(seed)
    h, w = img.shape[:2]
    # put the page on a darker "table" and photograph it at an angle
    pad = int(0.08 * w)
    canvas = np.full((h + 2 * pad, w + 2 * pad, 3), (90, 100, 110), np.uint8)
    canvas[pad:pad + h, pad:pad + w] = img
    H, W = canvas.shape[:2]
    j = lambda s: r.uniform(-s, s)
    src = np.float32([[0, 0], [W, 0], [W, H], [0, H]])
    dst = np.float32([[j(0.03) * W, j(0.03) * H], [W + j(0.03) * W, j(0.03) * H],
                      [W + j(0.02) * W, H + j(0.02) * H], [j(0.02) * W, H + j(0.02) * H]])
    P = cv2.getPerspectiveTransform(src, dst)
    canvas = cv2.warpPerspective(canvas, P, (W, H), borderValue=(70, 75, 80))
    # uneven lighting
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    cx, cy = r.uniform(0.2, 0.8) * W, r.uniform(0.2, 0.8) * H
    light = 1.0 - 0.28 * (((xx - cx) / W) ** 2 + ((yy - cy) / H) ** 2) ** 0.5
    canvas = np.clip(canvas.astype(np.float32) * light[..., None] * np.array([0.98, 0.96, 0.92]), 0, 255).astype(np.uint8)
    canvas = cv2.GaussianBlur(canvas, (3, 3), 0.9)
    # phone-ish resolution + JPEG
    scale = 2400 / max(W, H)
    canvas = cv2.resize(canvas, (int(W * scale), int(H * scale)), interpolation=cv2.INTER_AREA)
    ok, buf = cv2.imencode(".jpg", canvas, [cv2.IMWRITE_JPEG_QUALITY, 78])
    return cv2.imdecode(buf, cv2.IMREAD_COLOR)


def harsh(img, seed=0):
    """Worst-but-usable phone photo: page curl, shadow, motion blur, low res, heavy JPEG."""
    r = _rng(seed + 100)
    h, w = img.shape[:2]
    # page curl: bend rows sinusoidally
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    amp = r.uniform(10, 22)
    map_y = yy + amp * np.sin(np.pi * xx / w) * (yy / h)
    map_x = xx + 0.004 * w * np.sin(np.pi * yy / h)
    img = cv2.remap(img, map_x, map_y, cv2.INTER_LINEAR, borderValue=(255, 255, 255))
    img = photo(img, seed)
    H, W = img.shape[:2]
    # hand shadow across one corner
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    shadow = np.clip((xx / W + yy / H - r.uniform(1.1, 1.4)) * 4, 0, 1) * 0.45
    img = np.clip(img.astype(np.float32) * (1 - shadow[..., None]), 0, 255).astype(np.uint8)
    k = np.zeros((5, 5), np.float32)
    k[2, :] = 1 / 5
    img = cv2.filter2D(img, -1, k)
    scale = 1500 / max(H, W)
    img = cv2.resize(img, (int(W * scale), int(H * scale)), interpolation=cv2.INTER_AREA)
    ok, buf = cv2.imencode(".jpg", img, [cv2.IMWRITE_JPEG_QUALITY, 62])
    return cv2.imdecode(buf, cv2.IMREAD_COLOR)


def main(src, out_dir, seed=0):
    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)
    img = cv2.imread(str(src), cv2.IMREAD_COLOR)
    stem = Path(src).stem
    cv2.imwrite(str(out / f"{stem}.scan.png"), scan(img, seed))
    cv2.imwrite(str(out / f"{stem}.photo.jpg"), photo(img, seed), [cv2.IMWRITE_JPEG_QUALITY, 85])
    cv2.imwrite(str(out / f"{stem}.harsh.jpg"), harsh(img, seed), [cv2.IMWRITE_JPEG_QUALITY, 90])


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2], int(sys.argv[3]) if len(sys.argv) > 3 else 0)
