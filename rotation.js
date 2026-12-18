import * as T from './three.module.min.js'
import {RoomEnvironment} from './room.js'
const box=document.querySelector('.fridge'), canvas=box.querySelector('canvas'), photo=box.querySelector('img')
const controls=box.querySelector('.controls'), pause=document.querySelector('#spin'), still=document.querySelector('#still')
const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
renderer.setPixelRatio(Math.min(devicePixelRatio,2))
const scene=new T.Scene(), model=new T.Group(), camera=new T.OrthographicCamera(-4,4,5,-5,.1,100)
scene.add(model)
camera.position.set(0,-3,22)
camera.lookAt(0,0,0)
const pm=new T.PMREMGenerator(renderer), room=new RoomEnvironment()
scene.environment=pm.fromScene(room,.035).texture
room.dispose();pm.dispose()
const light=new T.DirectionalLight(0xfff4df,2)
light.position.set(5,8,6);scene.add(light)
const fill=new T.DirectionalLight(0xfff0da,4)
fill.position.set(-2,-7,3);scene.add(fill)
const gold=0xffbf56, steel=0xd5d2cc, brass=0xe5aa50, black=0x302836, copper=0xcb6937
const batches=new Map(), axis=new T.Vector3(0,1,0), tau=Math.PI*2
const pt=(r,a,y)=>new T.Vector3(r*Math.cos(a),y,r*Math.sin(a))
function add(geo,color,obj=new T.Object3D()){
 if(!batches.has(color))batches.set(color,new Map())
 const group=batches.get(color)
 if(!group.has(geo))group.set(geo,[])
 obj.updateMatrix();group.get(geo).push(obj.matrix.clone())
}
const cyl=new T.CylinderGeometry(1,1,1,24),disk=new T.CylinderGeometry(1,1,1,112),cube=new T.BoxGeometry()
function tube(p,q,r,color,shape=r>.4?disk:cyl){
 const o=new T.Object3D()
 o.position.lerpVectors(p,q,.5)
 o.scale.set(r,p.distanceTo(q),r)
 o.quaternion.setFromUnitVectors(axis,q.clone().sub(p).normalize())
 add(shape,color,o)
}
function post(r,a,y,z,w,c){tube(pt(r,a,y),pt(r,a,z),w,c)}
function block(r,a,y,x,h,d,color){
 const o=new T.Object3D()
 o.position.copy(pt(r,a,y));o.rotation.y=-a;o.scale.set(x,h,d);add(cube,color,o)
}
function wire(points,r,c){
 add(new T.TubeGeometry(new T.CatmullRomCurve3(points),points.length*3,r,7,false),c)
}
// Six cooling stages, with separate suspension rods, feedthroughs and thermal links.
const levels=[[4.34,2.44],[2.82,1.79],[1.05,1.61],[-.25,1.36],[-1.56,1.26],[-3.27,1.2]]
levels.forEach(([y,r],i)=>{
 const h=[.18,.12,.09,.055,.08,.13][i]
 post(0,0,y,y-h,r,gold)
 post(0,0,y-h,y-h-.024,r-.035,brass)
 post(0,0,y,y+.014,r-.03,steel)
 for(let j=0;j<32;j++){
  const a=j*tau/32
  post(r-.104,a,y-h-.025,y-h-.054,.036,steel)
  if(j%2===0)post(r-.29,a,y-h-.025,y-h-.029,.069,black)
 }
 if(!i)return
 const top=levels[i-1][0]-.09
 for(let j=0;j<6;j++){
  const a=j*tau/6+.18,b=r-.19
  post(b,a,y,top,.045,steel)
  for(const t of [y+.06,top-.07])post(b,a,t-.055,t+.055,.078,j%2?gold:steel)
 }
 post(.75,3.3,y,top,.12,copper)
 post(.83,.48,y,top,.152,steel)
 if(i===4){
  wire(Array.from({length:145},(_,k)=>pt(.83,.48,y+(top-y)*k/144).add(pt(.191,k*tau/16,0))),.029,gold)
 }else{
  for(let t=y+.08;t<top-.04;t+=.065)post(.83,.48,t,t+.029,.184,i===5?black:steel)
 }
 for(let j=0;j<14;j++){
  const a=tau*j/14+.08
  post(.52,a,y,top,.016,j%3?steel:gold)
  post(.52,a,top-.18,top,.039,gold)
  if((j+i)%3===0){
   block(.52,a,y+.24,.11,.32,.105,i===3?0x24417c:gold)
   post(.52,a,y+.4,y+.46,.04,steel)
  }
 }
 for(let j=0;j<7;j++){
  const a=j*.085+2.06
  wire([pt(.83,a,y),pt(.9,a+.13,y+.31),pt(.89,a-.12,top-.32),pt(.83,a,top)],.013,[black,copper,steel][j%3])
 }
})
for(let j=0;j<8;j++)post(1.95,j*tau/8,4.15,4.09,.1,steel)
post(0,0,-3.42,-3.52,.42,gold)
post(0,0,-3.52,-4.42,.21,gold)
post(0,0,-4.42,-4.51,.12,steel)
for(let j=0;j<4;j++){
 let a=j*tau/4
 post(.31,a,-3.48,-4.32,.025,steel)
 wire([pt(.39,a,-3.42),pt(.47,a,-3.82),pt(.3,a,-4.25)],.016,j%2?black:copper)
}
block(0,0,-4.32,.69,.05,.6,gold)
for(const [color,group] of batches){
 const mat=new T.MeshStandardMaterial({color,metalness:.69,roughness:.255,envMapIntensity:1.45})
 for(const [geo,matrices] of group){
  const mesh=new T.InstancedMesh(geo,mat,matrices.length)
  matrices.forEach((m,i)=>mesh.setMatrixAt(i,m))
  model.add(mesh)
 }
}
const motion=matchMedia('(prefers-reduced-motion: reduce)')
let spinning=!motion.matches, hovering=false, frame=0,last=0
function draw(t){
 if(last)model.rotation.y+=Math.min(t-last,100)*tau/28000
 last=t
 renderer.render(scene,camera)
 if(spinning&&!hovering&&!document.hidden&&visible&&!canvas.hidden)frame=requestAnimationFrame(draw)
}
function refresh(){
 cancelAnimationFrame(frame);last=0
 pause.textContent=spinning?'Pause':'Rotate'
 pause.hidden=canvas.hidden
 still.textContent=canvas.hidden?'Show 3D':'Show photo'
 if(canvas.hidden)return
 const w=canvas.clientWidth,h=canvas.clientHeight
 if(!w||!h)return
 const scale=Math.max(4.84,2.74*h/w)
 camera.top=scale;camera.bottom=-scale;camera.right=scale*w/h;camera.left=-camera.right
 camera.updateProjectionMatrix()
 renderer.setSize(w,h,false)
 draw(performance.now())
}
let visible=true
pause.onclick=()=>{spinning=!spinning;refresh()}
still.onclick=()=>{canvas.hidden=!canvas.hidden;photo.hidden=!canvas.hidden;refresh()}
canvas.onpointerenter=e=>{hovering=e.pointerType==='mouse';refresh()}
canvas.onpointerleave=()=>{hovering=false;refresh()}
motion.onchange=()=>{spinning=!motion.matches;refresh()}
document.addEventListener('visibilitychange',refresh)
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh()}).observe(box)
new ResizeObserver(refresh).observe(box)
canvas.onwebglcontextlost=()=>{canvas.hidden=true;photo.hidden=false;controls.hidden=true;refresh()}
renderer.render(scene,camera)
photo.hidden=true;canvas.hidden=false;controls.hidden=false;refresh()
