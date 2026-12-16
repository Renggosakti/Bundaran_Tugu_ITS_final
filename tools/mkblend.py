"""Buat aset_prosedural.blend dari GLB hasil export (tiap aset = satu Collection)."""
import bpy,sys
glb,out=sys.argv[1],sys.argv[2]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=glb)
nama={'oak':'Pohon Oak','maple':'Autumn Maple','smaple':'Sugar Maple','oakl':'Low Poly Oak','palem':'Date Palm','pwa':'Palem Kipas (Kit)','pry':'Palem Royal (Kit)','pco':'Palem Kelapa (Kit)','hyd':'Hydrangea','fbush':'Bush with Flowers','lampu':'Lampu Jalan Ganda','tiang':'Tiang Listrik','sains':'Gedung FKK','pos':'Pos Jaga'}
sc=bpy.context.scene
for o in list(sc.objects):
    if o.type=='EMPTY' and o.name in nama and o.parent is not None and o.parent.name=='Aset_Prosedural' or (o.type=='EMPTY' and o.name.split('.')[0] in nama):
        k=o.name.split('.')[0]
        col=bpy.data.collections.new(nama[k]);sc.collection.children.link(col)
        for c in [o]+list(o.children_recursive):
            for u in list(c.users_collection):u.objects.unlink(c)
            col.objects.link(c)
bpy.ops.wm.save_as_mainfile(filepath=out)
print([c.name for c in bpy.data.collections],len(bpy.data.objects))
