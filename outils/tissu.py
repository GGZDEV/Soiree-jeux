# Usage : python tissu.py <matière> <échelle> <graine> <largeur> <hauteur> <échantillons> <sortie.png> [raideur] [teinte r,g,b]   (pip install bpy)
import bpy,sys,math,random
from mathutils import noise,Vector
nom,echelle,graine,W,H,spp,sortie=sys.argv[1],float(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]),int(sys.argv[5]),int(sys.argv[6]),sys.argv[7]
raideur=float(sys.argv[8]) if len(sys.argv)>8 else 1.0
M='./matieres/'   # images <nom>_diff.jpg, _rough.jpg et _nor_gl.jpg de Poly Haven
bpy.ops.wm.read_factory_settings(use_empty=True)
S=bpy.context.scene
nx,ny=150,92;lx,ly=2.3,1.4   # le cadre montre 1,6 x 0,9 m
v=[((i/nx-.5)*lx,(j/ny-.5)*ly,.012+.012*noise.noise(Vector((i*.05+graine,j*.05,graine)))) for j in range(ny+1) for i in range(nx+1)]
f=[(j*(nx+1)+i,j*(nx+1)+i+1,(j+1)*(nx+1)+i+1,(j+1)*(nx+1)+i) for j in range(ny) for i in range(nx)]
me=bpy.data.meshes.new('t');me.from_pydata(v,[],f);uv=me.uv_layers.new()
for l in me.loops:
    p=me.vertices[l.vertex_index].co;uv.data[l.index].uv=(p.x/echelle,p.y/echelle)
for p in me.polygons:p.use_smooth=True
o=bpy.data.objects.new('t',me);S.collection.objects.link(o)
bord=[k for k,(x,y,z) in enumerate(v) if abs(x)>lx/2-.006 or abs(y)>ly/2-.006]
g=o.vertex_groups.new(name='bord');g.add(bord,1,'REPLACE')
o.shape_key_add(name='base');k=o.shape_key_add(name='serre')
for i in bord:
    x,y,z=v[i];n=noise.noise(Vector((x*2.2,y*2.2,graine+5)));m=noise.noise(Vector((x*2.2,y*2.2,graine+9)))
    k.data[i].co=(x*.86+n*.10,y*.85+m*.10,.005)
k.value=0;k.keyframe_insert('value',frame=1);k.value=1;k.keyframe_insert('value',frame=45)
c=o.modifiers.new('c','CLOTH');s=c.settings
s.quality=5;s.mass=.35;s.tension_stiffness=25;s.compression_stiffness=25;s.shear_stiffness=8;s.bending_stiffness=2.5*raideur;s.air_damping=3;s.vertex_group_mass='bord'
c.collision_settings.distance_min=.003;c.collision_settings.use_self_collision=False
c.point_cache.frame_end=70;S.frame_end=70
bpy.ops.mesh.primitive_plane_add(size=6);sol=bpy.context.object;sol.modifiers.new('x','COLLISION');sol.collision.thickness_outer=.002;sol.collision.cloth_friction=1.5
for t in range(1,71):S.frame_set(t)
sub=o.modifiers.new('s','SUBSURF');sub.levels=sub.render_levels=2
mat=bpy.data.materials.new('m');mat.use_nodes=True;N=mat.node_tree;b=N.nodes['Principled BSDF']
def tex(m,cs):
    t=N.nodes.new('ShaderNodeTexImage');t.image=bpy.data.images.load(M+f'{nom}_{m}.jpg');t.image.colorspace_settings.name=cs;return t
d=tex('diff','sRGB');r=tex('rough','Non-Color');n=tex('nor_gl','Non-Color');nm=N.nodes.new('ShaderNodeNormalMap');nm.inputs['Strength'].default_value=3
L=N.links
teinte=sys.argv[9] if len(sys.argv)>9 else ''
if teinte:
    bw=N.nodes.new('ShaderNodeRGBToBW');mu=N.nodes.new('ShaderNodeMix');mu.data_type='RGBA';mu.blend_type='MULTIPLY';mu.inputs[0].default_value=1
    q=N.nodes.new('ShaderNodeMath');q.operation='MULTIPLY';q.inputs[1].default_value=4.0
    L.new(d.outputs[0],bw.inputs[0]);L.new(bw.outputs[0],q.inputs[0]);L.new(q.outputs[0],mu.inputs[6]);mu.inputs[7].default_value=tuple(float(x) for x in teinte.split(','))+(1,);L.new(mu.outputs[2],b.inputs['Base Color'])
else: L.new(d.outputs[0],b.inputs['Base Color']);L.new(r.outputs[0],b.inputs['Roughness']);L.new(n.outputs[0],nm.inputs['Color']);L.new(nm.outputs[0],b.inputs['Normal'])
b.inputs['Sheen Weight'].default_value=.08;b.inputs['Specular IOR Level'].default_value=0
o.data.materials.append(mat)
def aire(pos,taille,puis,coul):
    l=bpy.data.lights.new('l','AREA');l.size=taille;l.energy=puis;l.color=coul;a=bpy.data.objects.new('l',l);a.location=pos;a.rotation_euler=(Vector((0,0,0))-Vector(pos)).to_track_quat('-Z','Y').to_euler();S.collection.objects.link(a)
aire((-3.0,2.0,1.35),.5,260,(1,.84,.66))      # lampe basse, en haut à gauche
aire((1.5,-.6,2.2),2.2,16,(.80,.88,1))
w=bpy.data.worlds.new('w');S.world=w;w.use_nodes=True;w.node_tree.nodes['Background'].inputs[0].default_value=(.9,.88,.85,1);w.node_tree.nodes['Background'].inputs[1].default_value=.35
cam=bpy.data.cameras.new('c');cam.type='ORTHO';cam.ortho_scale=1.6;co=bpy.data.objects.new('c',cam);co.location=(0,0,3);S.collection.objects.link(co);S.camera=co
S.render.threads_mode='FIXED';S.render.threads=2;S.render.engine='CYCLES';S.cycles.device='CPU';S.cycles.samples=spp;S.cycles.use_denoising=True
S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast'
S.render.resolution_x,S.render.resolution_y=W,H;S.render.image_settings.file_format='PNG';S.render.filepath=sortie
bpy.ops.render.render(write_still=True)
