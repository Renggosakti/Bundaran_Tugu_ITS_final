"""Pecah aset_prosedural.blend menjadi satu file .blend per aset (jalankan dengan python + bpy)."""
import bpy,sys,os,re
src,outdir=sys.argv[1],sys.argv[2]
os.makedirs(outdir,exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=src)
names=[c.name for c in bpy.data.collections]
for n in names:
    bpy.ops.wm.open_mainfile(filepath=src)
    for c in list(bpy.data.collections):
        if c.name!=n:
            for o in list(c.objects):bpy.data.objects.remove(o,do_unlink=True)
            bpy.data.collections.remove(c)
    for o in list(bpy.data.objects):          # sisakan hanya objek milik koleksi ini
        if not any(c.name==n for c in o.users_collection):bpy.data.objects.remove(o,do_unlink=True)
    # pindahkan ke origin
    top=[o for o in bpy.data.objects if o.parent is None]
    for o in top:o.location.x=0
    f=re.sub(r'[^a-z0-9]+','_',n.lower()).strip('_')+'.blend'
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(outdir,f),compress=True)
    print(f,len(bpy.data.objects))
