"""Hàm dựng hình dùng chung. Mọi tọa độ theo hệ của game: x phải, y lên, mũi xe hướng -z, đơn vị mét.

Mỗi đỉnh mang màu (COLOR_0) và một ô chất liệu (uv.x). uv.y cho biết phần nào được game đổi màu.
Danh sách FINISH và TINT phải khớp với src/render/assets.ts.
"""
import json, math, os, struct
import numpy as np
import bpy, bmesh
from mathutils import Matrix, Vector, noise
from mathutils.bvhtree import BVHTree

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/assets/models')
FINISH = ['cloth', 'plastic', 'paint', 'chrome', 'rubber', 'glass', 'headlamp', 'taillamp']
TINT = ['fixed', 'body', 'shirt', 'helmet']
TIRE, DARK, METAL, STEEL, SKIN, GLASS, WHITE = 0x17171a, 0x222227, 0xb9bcc2, 0x6d7078, 0xc98f62, 0x141d26, 0xffffff

def V(p): return Vector((p[0], -p[2], p[1]))  # game -> Blender

def linear(hex_):
    c = [((hex_ >> s) & 255) / 255 for s in (16, 8, 0)]
    return [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]

class Part:
    """Một node trong file .glb; gốc tọa độ đặt ở pivot."""
    def __init__(self, name, pivot=(0, 0, 0)):
        self.name, self.pivot, self.bm = name, V(pivot), bmesh.new()
        self.col = self.bm.verts.layers.float_color.new('Color')
        self.uv = self.bm.loops.layers.uv.new('UVMap')
        self.nrm = self.bm.verts.layers.float_vector.new('soft')  # hướng sáng tự đặt cho lá, 0 là theo mặt lưới

    def _add(self, src, color, finish, tint, sharp=40):
        bmesh.ops.recalc_face_normals(src, faces=src.faces)
        rgb, u, v = linear(color), (FINISH.index(finish) + 0.5) / len(FINISH), 1 - (TINT.index(tint) + 0.5) / len(TINT)
        new = [self.bm.verts.new(x.co) for x in src.verts]
        for a, x in zip(new, src.verts): a[self.col] = (*rgb, 1)
        src.verts.index_update()
        for f in src.faces:
            g = self.bm.faces.new([new[x.index] for x in f.verts])
            g.smooth = True
            for l in g.loops: l[self.uv].uv = (u, v)
        self.bm.edges.ensure_lookup_table()
        for a in src.edges:
            if len(a.link_faces) == 2 and a.calc_face_angle(0) > math.radians(sharp):
                e = self.bm.edges.get([new[x.index] for x in a.verts])
                if e: e.smooth = False
        src.free()
        return self

    def box(self, size, at, color, finish='plastic', tint='fixed', rot=(0, 0, 0), r=0.02, seg=2):
        """Hộp bo cạnh; rot là góc quay quanh x, y, z của game."""
        b = bmesh.new()
        bmesh.ops.create_cube(b, size=1)
        for v in b.verts: v.co = Vector((v.co.x * size[0], v.co.y * size[2], v.co.z * size[1]))
        if r: bmesh.ops.bevel(b, geom=b.edges[:], offset=min(r, min(size) * 0.45), segments=seg, profile=0.5, affect='EDGES')
        m = Matrix.Translation(V(at)) @ Matrix.Rotation(rot[1], 4, 'Z') @ Matrix.Rotation(rot[0], 4, 'X') @ Matrix.Rotation(-rot[2], 4, 'Y')
        b.transform(m)
        return self._add(b, color, finish, tint)

    def ball(self, r, at, color, finish='plastic', tint='fixed', scale=(1, 1, 1), seg=14, keep=None, lump=0):
        """lump làm bề mặt sần (tán lá). keep(x, y, z) lọc các mặt giữ lại, tính theo hướng từ tâm trong hệ game."""
        b = bmesh.new()
        bmesh.ops.create_uvsphere(b, u_segments=seg, v_segments=max(6, seg * 2 // 3), radius=1)
        if keep:
            drop = [f for f in b.faces if not keep(*(lambda c: (c.x, c.z, -c.y))(f.calc_center_median().normalized()))]
            bmesh.ops.delete(b, geom=drop, context='FACES')
        if lump:
            for v in b.verts: v.co *= 1 + lump * noise.noise(v.co * 2.6 + Vector(at) * 3.1)
        for v in b.verts: v.co = Vector((v.co.x * r * scale[0], v.co.y * r * scale[2], v.co.z * r * scale[1])) + V(at)
        return self._add(b, color, finish, tint, 60 if lump else 40)

    def leaf(self, at, out, size, color, soft, rnd, tint='body', wide=0.62):
        """Một chiếc lá hình thoi gập nhẹ ở gân giữa, quay mặt theo out (hệ game). soft: hướng sáng, để cả tán sáng tối liền mạch."""
        n = (V(out).normalized() + Vector((rnd.uniform(-0.6, 0.6), rnd.uniform(-0.6, 0.6), rnd.uniform(-0.35, 0.5)))).normalized()
        a = n.cross(Vector((rnd.uniform(-1, 1), rnd.uniform(-1, 1), rnd.uniform(-0.6, 0.6)))).normalized(); b = n.cross(a); c = V(at)
        rgb, soft = linear(color), V(soft).normalized()
        vs = [self.bm.verts.new(p) for p in (c - a * size, c - b * size * wide - n * size * 0.16, c + a * size, c + b * size * wide - n * size * 0.16)]
        for v in vs: v[self.col] = (*rgb, 1); v[self.nrm] = soft
        for tri in ((0, 1, 2), (0, 2, 3)):
            f = self.bm.faces.new([vs[i] for i in tri]); f.smooth = True
            for l in f.loops: l[self.uv].uv = (0.5 / len(FINISH), 1 - (TINT.index(tint) + 0.5) / len(TINT))

    def loft(self, pts, color, finish='plastic', tint='fixed', n=12, e=2.0, sub=0, cap=True, closed=False, sharp=50, only=None):
        """Vỏ trơn qua các mặt cắt (x, y, z, nửa rộng, nửa cao). e lớn thì mặt cắt vuông hơn; sub thêm mặt cắt nội suy. only(góc) giữ lại một phần vòng vỏ."""
        P = [list(map(float, p)) for p in pts]
        if sub:
            Q, m = [], len(P)
            at = (lambda i: P[i % m]) if closed else (lambda i: P[min(max(i, 0), m - 1)])
            for i in range(m if closed else m - 1):
                a, b, c, d = at(i - 1), at(i), at(i + 1), at(i + 2)
                for k in range(sub + 1):
                    t = k / (sub + 1)
                    Q.append([0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3) for j in range(5)])
            if not closed: Q.append(P[-1])
            P = Q
        C = [V(p) for p in P]; m = len(P)
        if cap and not closed:  # đầu bo tròn
            for end, inner in ((0, 1), (m - 1, m - 2)):
                d = (C[end] - C[inner]).normalized(); h = min(P[end][3], P[end][4])
                ring = [(C[end] + d * h * 0.45, 0.78), (C[end] + d * h * 0.62, 0.4)]
                extra = [(c, [*P[end][:3], P[end][3] * k, P[end][4] * k]) for c, k in ring]
                if end == 0: C = [c for c, _ in reversed(extra)] + C; P = [p for _, p in reversed(extra)] + P; m += 2
                else: C += [c for c, _ in extra]; P += [p for _, p in extra]
            m = len(P)
        b, rings, X = bmesh.new(), [], Vector((1, 0, 0))
        for i in range(m):
            a, c = (C[(i - 1) % m], C[(i + 1) % m]) if closed else (C[max(i - 1, 0)], C[min(i + 1, m - 1)])
            t = (c - a).normalized()
            s = X - t * X.dot(t)
            if s.length < 0.35: s = Vector((0, 1, 0)) - t * t.y
            s.normalize(); u = s.cross(t); ring = []
            for k in range(n):
                q = 2 * math.pi * (k + 0.5) / n; cs, sn = math.cos(q), math.sin(q)
                f = lambda x: math.copysign(abs(x) ** (2 / e), x)
                ring.append(b.verts.new(C[i] + s * P[i][3] * f(cs) + u * P[i][4] * f(sn)))
            rings.append(ring)
        for i in range(m if closed else m - 1):
            A, B = rings[i], rings[(i + 1) % m]
            for k in range(n):
                if only is None or only(360 * (k + 1) / n): b.faces.new([A[k], A[(k + 1) % n], B[(k + 1) % n], B[k]])
        if not closed and only is None: b.faces.new(rings[0]); b.faces.new(rings[-1])
        return self._add(b, color, finish, tint, sharp)

    def tube(self, pts, r, color, finish='chrome', n=6, sub=0, tint='fixed'):
        return self.loft([(*p, r, r) for p in pts], color, finish, tint, n=n, sub=sub)

    def disc(self, r, w, at, color, finish='plastic', tint='fixed', axis=(1, 0, 0), n=16, r2=None):
        """Trụ dẹt, bo mép nhẹ."""
        a = Vector(axis).normalized(); r2 = r if r2 is None else r2; b = min(w * 0.3, r * 0.2)
        p = [Vector(at) + a * d for d in (-w / 2, -w / 2 + b, w / 2 - b, w / 2)]
        return self.loft([(*q, k, k) for q, k in zip(p, (r - b, r, r2, r2 - b))], color, finish, tint, n=n, cap=False)

    def ring(self, R, r, at, color, finish, n=24, k=8, squash=1.0):
        """Vành tròn quay quanh trục x."""
        b, G = bmesh.new(), []
        for i in range(n):
            q = 2 * math.pi * i / n
            G.append([b.verts.new(V((at[0] + math.sin(t) * r * squash, at[1] + math.cos(q) * (R + math.cos(t) * r), at[2] + math.sin(q) * (R + math.cos(t) * r)))) for t in (2 * math.pi * j / k for j in range(k))])
        for i in range(n):
            for j in range(k): b.faces.new([G[i][j], G[(i + 1) % n][j], G[(i + 1) % n][(j + 1) % k], G[i][(j + 1) % k]])
        return self._add(b, color, finish, 'fixed', 60)

    def arc(self, at, R, a0, a1, w, h, color, finish='paint', tint='fixed', n=8):
        """Chắn bùn: dải cong quanh trục x; góc 0 là đỉnh bánh, dương về phía trước."""
        pts = []
        for i in range(n + 1):
            q = a0 + (a1 - a0) * i / n
            pts.append((at[0], at[1] + math.cos(q) * R, at[2] - math.sin(q) * R, w, h))
        return self.loft(pts, color, finish, tint, n=10, e=3)

def shade(groups, rays=20, reach=0.28, strength=0.75):
    """Nướng bóng tiếp xúc vào màu đỉnh. groups: danh sách [(Part, dời), ...], mỗi nhóm là một vật hoàn chỉnh."""
    golden = math.pi * (3 - math.sqrt(5)); dirs = []
    for i in range(rays):
        z = 1 - (i + 0.5) / rays; s = math.sqrt(1 - z * z); dirs.append(Vector((s * math.cos(i * golden), s * math.sin(i * golden), z)))
    for group in groups:
        whole = bmesh.new()
        for p, off in group:
            t = p.bm.copy(); t.transform(Matrix.Translation(V(off)))
            me = bpy.data.meshes.new('t'); t.to_mesh(me); whole.from_mesh(me); t.free(); bpy.data.meshes.remove(me)
        tree = BVHTree.FromBMesh(whole); whole.free()
        for p, off in group:
            p.bm.normal_update()
            for v in p.bm.verts:
                n = v[p.nrm] if v[p.nrm].length > 0.5 else v.normal
                q = n.to_track_quat('Z', 'Y'); o = v.co + V(off) + n * 0.004; hit = 0.0
                for d in dirs:
                    dist = tree.ray_cast(o, q @ d, reach)[3]
                    if dist is not None: hit += 1 - dist / reach
                k = 1 - strength * min(1, hit / rays * 1.5); c = v[p.col]
                v[p.col] = (c[0] * k, c[1] * k, c[2] * k, 1)

def to_mesh(p, name, mat):
    me = bpy.data.meshes.new(name); p.bm.to_mesh(me); me.materials.append(mat)
    soft = [Vector(d.vector) for d in me.attributes['soft'].data]
    if any(s.length > 0.5 for s in soft): me.normals_split_custom_set([soft[l.vertex_index] if soft[l.vertex_index].length > 0.5 else Vector(me.corner_normals[i].vector) for i, l in enumerate(me.loops)])
    me.attributes.remove(me.attributes['soft'])
    me.color_attributes.render_color_index = me.color_attributes.active_color_index = 0  # thiếu dòng này thì COLOR_0 toàn trắng
    return me

def shrink(path):
    """Nén .glb khoảng một nửa bằng số nguyên (KHR_mesh_quantization, GLTFLoader đọc sẵn được). Mỗi node nhận một tỉ lệ để trả vị trí về mét."""
    raw = open(path, 'rb').read(); n = struct.unpack('<I', raw[12:16])[0]
    j, data = json.loads(raw[20:20 + n]), raw[28 + n:]; views, out = [], bytearray()
    def read(i):
        a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]
        kind, width = {5126: '<f4', 5123: '<u2', 5125: '<u4'}[a['componentType']], {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
        return np.frombuffer(data, kind, a['count'] * width, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, width)
    def write(i, rows, target, **info):
        while len(out) % 4: out.append(0)
        b = rows.tobytes(); view = dict(buffer=0, byteOffset=len(out), byteLength=len(b), target=target)
        if target == 34962: view['byteStride'] = rows.dtype.itemsize * rows.shape[1]
        out.extend(b); j['accessors'][i].update(bufferView=len(views), **info); views.append(view); j['accessors'][i].pop('byteOffset', None)
    def pad(rows, width): return np.hstack([rows, np.zeros((len(rows), width - rows.shape[1]), rows.dtype)])  # mỗi đỉnh phải thẳng hàng 4 byte
    for node in j['nodes']:
        p = j['meshes'][node['mesh']]['primitives'][0]; at = p['attributes']
        pos = read(at['POSITION']); k = float(np.abs(pos).max()); q = np.round(pos / k * 32767).astype('<i2')
        nor, uv, col, idx = read(at['NORMAL']), read(at['TEXCOORD_0']), read(at['COLOR_0']), read(p['indices'])
        node['scale'] = [k] * 3
        write(at['POSITION'], pad(q, 4), 34962, componentType=5122, normalized=True, min=q.min(0).tolist(), max=q.max(0).tolist())
        write(at['NORMAL'], pad(np.round(nor * 127).astype('i1'), 4), 34962, componentType=5120, normalized=True)
        write(at['TEXCOORD_0'], pad(np.round(uv * 255).astype('u1'), 4), 34962, componentType=5121, normalized=True)
        write(at['COLOR_0'], pad(col[:, :3], 4), 34962, type='VEC3')
        write(p['indices'], idx, 34963)
    while len(out) % 4: out.append(0)
    j['bufferViews'], j['buffers'] = views, [dict(byteLength=len(out))]
    for key in ('extensionsUsed', 'extensionsRequired'): j[key] = ['KHR_mesh_quantization']
    head = json.dumps(j, separators=(',', ':')).encode(); head += b' ' * (-len(head) % 4)
    open(path, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(head) + len(out)) + struct.pack('<I4s', len(head), b'JSON') + head + struct.pack('<I4s', len(out), b'BIN\0') + out)

def export(file, parts, far=0.08):
    """parts: [(Part, vị trí node)]. Mỗi Part thành một node cùng tên, kèm bản <tên>_far giảm tam giác để dùng ở xa."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    mat = bpy.data.materials.new('Model'); tris = {}
    for p, at in parts:
        bmesh.ops.triangulate(p.bm, faces=p.bm.faces[:])
        p.bm.transform(Matrix.Translation(-p.pivot))
        me = to_mesh(p, p.name, mat)
        ob = bpy.data.objects.new(p.name, me); ob.location = V(at) + p.pivot
        bpy.context.scene.collection.objects.link(ob); tris[p.name] = len(me.polygons)
        if far:
            own = getattr(p, 'low', None)  # bản xa dựng riêng, dành cho vật có chi tiết mảnh mà Blender rút gọn sẽ mất
            if own:
                bmesh.ops.triangulate(own.bm, faces=own.bm.faces[:]); own.bm.transform(Matrix.Translation(-p.pivot))
            low = bpy.data.objects.new(p.name + '_far', to_mesh(own, p.name + '_far', mat) if own else me.copy()); low.location = ob.location
            bpy.context.scene.collection.objects.link(low)
            if own: continue
            m = low.modifiers.new('d', 'DECIMATE'); m.ratio = far
            low.data = bpy.data.meshes.new_from_object(low.evaluated_get(bpy.context.evaluated_depsgraph_get())); low.modifiers.clear()
            low.data.color_attributes.render_color_index = 0
            box = [[f(v.co[i] for v in me.vertices) for i in range(3)] for f in (min, max)]
            for v in low.data.vertices: v.co = [min(max(v.co[i], box[0][i]), box[1][i]) for i in range(3)]  # rút gọn có thể đẩy đỉnh ra ngoài, làm vật chìm xuống đất
    os.makedirs(OUT, exist_ok=True); path = os.path.join(OUT, file)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_animations=False, export_yup=True, export_skins=False, export_morph=False)
    shrink(path)
    print('EXPORT', file, os.path.getsize(path) // 1024, 'KB', tris)

def preview(png, layout, eye=(3.2, 1.9, 3.6), look=(0, 0.8, 0), size=(1500, 900), lens=40):
    """Ảnh xem nhanh bằng Workbench. layout: {tên node: [vị trí thêm, ...]}; tên không có thì ẩn."""
    sc = bpy.context.scene
    for ob in list(sc.objects):
        for i, off in enumerate(layout.get(ob.name, [])):
            c = ob.copy(); c.location = ob.location + V(off); sc.collection.objects.link(c)
        ob.hide_render = True
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); cam.data.lens = lens; cam.location = V(eye)
    cam.rotation_euler = (V(look) - V(eye)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(cam); sc.camera = cam
    sc.render.engine = 'BLENDER_WORKBENCH'; s = sc.display.shading
    s.light, s.color_type, s.show_cavity = 'STUDIO', 'VERTEX', False
    sc.render.resolution_x, sc.render.resolution_y = size; sc.render.filepath = png
    bpy.ops.render.render(write_still=True)
