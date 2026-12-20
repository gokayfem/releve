"""Re-index the CC0 MakeHuman bind mesh for the Kestrel 23-joint hierarchy."""

import json, numpy as np
from pathlib import Path

root = Path(__file__).resolve().parents[1]
ref = root / "reference"
out = root / "src"
v = []
faces = []
parts = []
group = None
for l in (ref / "base.obj").read_text().splitlines():
    if l.startswith("v "):
        v.append(list(map(float, l.split()[1:])))
    if l.startswith("g "):
        group = l.split()[1]
    if l.startswith("f ") and group in [
        "body",
        "helper-l-eye",
        "helper-r-eye",
        "helper-tights",
    ]:
        face = [int(t.split("/")[0]) - 1 for t in l.split()[1:]]
        faces.append(face)
        parts.append(group)
v = np.array(v)
m = np.loadtxt(ref / "caucasian-female-young.target")
v[m[:, 0].astype(int)] += m[:, 1:]
sk = json.loads((ref / "default.mhskel").read_text())
weights = json.loads((ref / "default_weights.mhw").read_text())["weights"]


def head(k):
    return v[sk["joints"][sk["bones"][k]["head"]]].mean(0)


o = head("spine05")
v = (v - o) * 0.108
j = {
    "root": np.zeros(3),
    "pelvis": np.zeros(3),
    "spine_1": head("spine04"),
    "spine_2": head("spine02"),
    "chest": head("spine01"),
    "neck": head("neck01"),
    "head": head("neck03"),
}
for side in ["L", "R"]:
    for a, b in zip(
        ["clavicle", "upperarm", "lowerarm", "hand", "thigh", "calf", "foot", "ball"],
        [
            "clavicle",
            "upperarm01",
            "lowerarm01",
            "wrist",
            "upperleg01",
            "lowerleg01",
            "foot",
            "toe1-1",
        ],
    ):
        j[a + "_" + side.lower()] = head(b + "." + side)
order = list(j)


def assign(name):
    if name in ("spine02", "spine03"):
        return "spine_2"
    if name in ("spine04", "spine05"):
        return "spine_1"
    if name.startswith(("breast", "spine01")):
        return "chest"
    if name.startswith(("root", "pelvis")):
        return "pelvis"
    if name.startswith("neck"):
        return "neck"
    pref = {
        "clavicle": "clavicle",
        "shoulder": "clavicle",
        "upperarm": "upperarm",
        "lowerarm": "lowerarm",
        "finger": "hand",
        "wrist": "hand",
        "metacar": "hand",
        "upperleg": "thigh",
        "lowerleg": "calf",
        "foot": "foot",
        "toe": "ball",
    }
    for k, b in pref.items():
        if name.startswith(k):
            return b + "_" + name[-1].lower()
    return "head"


weights0 = np.zeros((len(v), len(j)))
for b, ws in weights.items():
    k = order.index(assign(b))
    for i, w in ws:
        weights0[i, k] += w
facesOut = []
verts = {}
tags = []
for face, part in zip(faces, parts):
    points = v[face]
    y = points[:, 1].mean()
    tag = {"body": 0, "helper-tights": 1, "helper-l-eye": 2, "helper-r-eye": 2}[part]
    if tag == 1 and (y < -0.145 or y > 0.607 or abs(points[:, 0].mean()) > 0.185):
        continue
    # Inner torso is hidden by the bodice. Don't keep internal faces.
    if tag == 0 and 0.023 < y < 0.359 and abs(points[:, 0].mean()) < 0.164:
        continue
    idx = []
    for k in face:
        if k not in verts:
            verts[k] = len(verts)
            tags.append(tag)
        idx.append(verts[k])
    for n in range(2, len(idx)):
        facesOut.extend([idx[0], idx[n - 1], idx[n]])
inds = list(verts)
w = weights0[inds]
w[np.max(w, axis=1) < 1e-6, order.index("head")] = 1.0
joint = np.argsort(-w, axis=1)[:, :4]
W = np.take_along_axis(w, joint, axis=1)
W /= np.maximum(1e-8, W.sum(axis=1, keepdims=True))
print(
    "vertices",
    len(inds),
    "weights",
    np.sum((joint[:, 0] == 6) & (v[inds, 1] < 0.4)),
    "steps",
    len(facesOut) // 3,
)
buf = np.column_stack([v[inds], joint, W, tags]).astype("<f4")
(out / "model.bin").write_bytes(
    np.array([len(inds), len(facesOut)], "<u4").tobytes()
    + buf.tobytes()
    + np.array(facesOut, "<u2").tobytes()
)
(out / "bind.json").write_text(
    json.dumps({n: p.round(7).tolist() for n, p in j.items()}, indent=1)
)
print("foot", v[inds][joint[:, 0] == order.index("ball_l")].max(0))
