# Gom mọi model của game vào một file .blend để mở xem trong Blender:
#   blender --background --factory-startup --python tools/blender/view.py
# Kết quả: tools/blender/xem-model.blend (không đưa vào git). Đây là bản để xem, sửa model thì sửa trong riders.py, street.py, city.py.
import bpy, os
here = os.path.dirname(os.path.abspath(__file__))
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete()
row = 0
for name in ('riders', 'street', 'city'):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(here, '../../public/assets/models', name + '.glb'))
    coll = bpy.data.collections.new(name); bpy.context.scene.collection.children.link(coll)
    x = depth = 0
    for ob in sorted(set(bpy.data.objects) - before, key=lambda o: o.name):
        for c in list(ob.users_collection): c.objects.unlink(ob)
        coll.objects.link(ob)
        if ob.type != 'MESH': continue
        if ob.name.endswith('_far'): ob.hide_set(True); ob.hide_render = True; continue
        ob.location = (x + ob.dimensions.x / 2, row, 0)
        x += ob.dimensions.x + 1; depth = max(depth, ob.dimensions.y)
        if x > 45: x = 0; row += depth + 2; depth = 0
    row += depth + 5
for screen in bpy.data.screens:
    for area in screen.areas:
        for space in area.spaces:
            if space.type == 'VIEW_3D': space.shading.type = 'SOLID'; space.shading.color_type = 'VERTEX'; space.shading.light = 'STUDIO'
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(here, 'xem-model.blend'), compress=True)
meshes = [o for o in bpy.data.objects if o.type == 'MESH']
print('SAVED', len(meshes), 'model')
