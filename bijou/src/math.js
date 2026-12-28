import * as T from 'three'
export const V=(...a)=>new T.Vector3(...a),M=()=>new T.Matrix4(),C=v=>new T.Color(v)
export const {sin,cos,PI,exp,sqrt,abs,min,max,pow,hypot}=Math,TAU=PI*2,rad=PI/180
export const clamp=(f,a=0,b=1)=>max(a,min(b,f)),mix=(a,b,k)=>a+(b-a)*k
export function smooth(lo,hi,x){x=clamp((x-lo)/(hi-lo));return x*x*(3-2*x)}
export const ease=(f,dt)=>1-exp(-f*dt)
export const RX=a=>M().makeRotationX(a*rad),RY=a=>M().makeRotationY(a*rad),RZ=a=>M().makeRotationZ(a*rad)
export const move=(x,y,z)=>M().makeTranslation(x,y,z)
export const turn=(p,m)=>move(p.x,p.y,p.z).multiply(m).multiply(move(-p.x,-p.y,-p.z))
export const uni=value=>({value})
export function random(seed){return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)}
export function mesh(parent,g,mat,x=0,y=0,z=0,shadow=true){
 const obj=new T.Mesh(g,mat)
 obj.position.set(x,y,z);obj.castShadow=obj.receiveShadow=shadow;parent.add(obj);return obj
}
export function group(parent,x=0,y=0,z=0){
 const obj=new T.Group();parent.add(obj);obj.position.set(x,y,z);return obj
}
export function std(color,roughness=.43,metalness=0,params={}){
 return new T.MeshStandardMaterial({color,roughness,metalness,...params})
}
