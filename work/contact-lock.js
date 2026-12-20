// Find the greatest permitted plantar flexion about the ankle. Each point on
// a pad imposes a separate upper bound. The limiting pad may change during
// the motion. All corrections are made before the skin and the plates draw.
function plantForefoot(side){
 const limb=side.root.children[0],root=side.root
 const {position:p,skinIndex:ix,skinWeight:wt}=limb.geometry.attributes
 const v=new T.Vector3(),m=root.matrixWorld.elements
 const piv=rig.tibia
 const a=m[1],b=m[5],c=m[9],d=m[13]
 const eligible=[]
 let low=1e6
 for(let j=0;j<p.count;j++){
   if(p.getY(j)>60)continue
   v.fromBufferAttribute(p,j)
   limb.applyBoneTransform(j,v)
   const y=a*v.x+b*v.y+c*v.z+d
   if(y>21||v.z-piv.z<34)continue
   eligible.push(j)
   low=Math.min(low,y)
 }
 const pins=new Int32Array(eligible)
 const data=p.array,idx=ix.array,ws=wt.array
 const base=new T.Matrix4().makeTranslation(-piv.x,-piv.y,-piv.z)
 const anchor=new T.Matrix4().makeTranslation(piv.x,piv.y,piv.z)
 const turn=new T.Matrix4()
 const rows=new Float64Array(8*13)
 return joints=>{
   // Two rows of every transform give height and its angular derivative.
   for(let n=0;n<joints.length;n++){
    const e=joints[n].elements
    for(let r=0;r<4;r++){
      const h=e[4*r+1],f=e[4*r+2],k=n*8+r
      rows[k]=a*e[4*r]+b*h+c*f
      rows[k+4]=b*f-c*h
    }
   }
   const offset=b*piv.z-c*piv.y
   let rad=.041
   for(let j=0;j<pins.length;j++){
    const n=pins[j],pos=n*3,off=n*4,x=data[pos],y=data[pos+1],z=data[pos+2]
    let h=d-low,s=-offset
    for(let k=off;k<off+4;k++){
     const w=ws[k]
     if(w===0)break
     const q=8*idx[k]
     h+=w*(rows[q]*x+rows[q+1]*y+rows[q+2]*z+rows[q+3])
     s+=w*(rows[q+4]*x+rows[q+5]*y+rows[q+6]*z+rows[q+7])
    }
    if(s>26&&h<rad*s)rad=h/s
   }
   if(Math.abs(rad)<1.5e-6||rad===.041)return
   turn.makeRotationX(clamp(rad,-.03,.041)).multiply(base).premultiply(anchor)
   for(let j=1;j<joints.length;j++)joints[j].premultiply(turn)
 }
}
