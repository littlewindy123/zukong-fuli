// RGB diffusion on a curved strip. Radius is in mm, Lambert response sampled along an arc.
function diffusionLut(T){
 const w=192,h=32,a=new Uint8Array(w*h*4)
 for(let y=0;y<h;y++){
  const bend=(y+.5)/h*.25
  const lobes=[[.39,1.8,4.7],[.28,.68,2.1],[.22,.56,1.12]]
  const mass=[[.24,.46,.30],[.46,.45,.09],[.60,.36,.04]]
  for(let x=0;x<w;x++){
   const theta=Math.acos(2*(x+.5)/w-1)
   const index=(x+y*w)*4
   for(let j=0;j<3;j++){
    let diffuse=0
    for(let q=0;q<3;q++){
     let sum=0,den=0
     for(let k=-15;k<=15;k++){
      const s=k*.215,b=Math.exp(-.5*s*s)
      sum+=b*Math.max(0,Math.cos(theta+bend*s*lobes[j][q]));den+=b
     }
     diffuse+=mass[j][q]*sum/den
    }
    a[index+j]=Math.round(255*diffuse)
   }
   a[index+3]=255
  }
 }
 const lut=new T.DataTexture(a,w,h)
 lut.minFilter=lut.magFilter=T.LinearFilter;lut.needsUpdate=true
 return lut
}
const scatterLight=`
 vec3 n0=normalize(vNormal);
 float cosT=clamp(dot(n0,directLight.direction),-1.,1.);
 vec2 deriv=vec2(length(dFdx(n0)),length(dFdy(n0)));
 float k=clamp(length(deriv)/max(.01,length(fwidth(vViewPosition))),0.,.246);
 float tilt=dot(geometryNormal,directLight.direction)-cosT;
 vec3 soft=texture2D(scatterMap,vec2(.5+.5*cosT,min(1.,4.*k+.136))).rgb;
 soft=max(vec3(0.),soft+vec3(.23,.44,.61)*tilt*smoothstep(-.18,.36,cosT));
 vec3 wrapGain=vec3(.035,.006,.003)*pow(1.-abs(cosT),3.);
 reflectedLight.directDiffuse += (soft+wrapGain)*directLight.color*BRDF_Lambert(material.diffuseColor);
`
const specHighlight=`
 PhysicalMaterial coat=material;
 coat.roughness=max(.28,material.roughness*.76);
 vec3 broad=BRDF_GGX_Multiscatter(directLight.direction,geometryViewDir,geometryNormal,material);
 vec3 tight=BRDF_GGX_Multiscatter(directLight.direction,geometryViewDir,geometryNormal,coat);
 reflectedLight.directSpecular+=irradiance*(broad*.63+tight*.17);
`
const direct=T.ShaderChunk.lights_physical_pars_fragment
 .replace('reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',scatterLight)
 .replace('reflectedLight.directSpecular += irradiance * BRDF_GGX_Multiscatter( directLight.direction, geometryViewDir, geometryNormal, material );',specHighlight)
const lut=diffusionLut(T)
const initialBuild=skin.onBeforeCompile
skin.onBeforeCompile=(shader,r)=>{
 initialBuild(shader,r)
 shader.uniforms.scatterMap={value:lut}
 shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_begin>', T.ShaderChunk.lights_fragment_begin.replace('directionalLightShadow.shadowIntensity,','directionalLightShadow.shadowIntensity * (1.-.96*legMask),'))
 shader.fragmentShader=shader.fragmentShader.replace('#include <lights_physical_pars_fragment>','uniform sampler2D scatterMap;\n'+direct)
}
