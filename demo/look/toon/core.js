/* Cartoon-real materials. BoozToon.wrap(THREE) hands the game a THREE whose
   Standard and Physical materials are one flat, stepped-light material, so the
   whole world changes look without touching how it is built. No normal,
   roughness, metal or occlusion maps: a map stays only where it carries
   identity (signs, plates, murals, stripes).
   Cost: Lambert light, a 3-step ramp and a haze with no texture fetch. */
(function(){
'use strict';
var B=window.BoozToon=window.BoozToon||{};
/* photo-real hex values are dusty; on flat shading they read as mud */
B.vivid=function(c){
  var h={};c.getHSL(h,'srgb');
  if(h.s>.07)h.s=Math.min(.86,h.s*1.34+.06);
  h.l=h.l<.5?h.l*1.10+.045:1-(1-h.l)*.90;
  return c.setHSL(h.h,h.s,Math.min(1,h.l),'srgb');
};
/* haze: colour away from the sun = fog colour, towards the sun = B.warm.
   Packed in the two numbers every fogged shader already receives. */
B.packHaze=function(fog,warm,sun,density){
  var az=Math.round(((Math.atan2(sun.z,sun.x)/(Math.PI*2))+1)%1*128)%128;
  fog.near=az+density;fog.far=warm;
};
/* display-space colour (what the eye sees), for the sky and water shaders */
B.vec=function(T,hex){return new T.Vector3((hex>>16)/255,(hex>>8&255)/255,(hex&255)/255);};
B.setVec=function(v,a,b,k){
  v.set(((a>>16)+((b>>16)-(a>>16))*k)/255,((a>>8&255)+((b>>8&255)-(a>>8&255))*k)/255,((a&255)+((b&255)-(a&255))*k)/255);return v;
};
B.hazeGLSL='vec3 toonHaze(vec3 cool,vec3 warm,vec2 toSun,vec2 ray){float s=max(dot(normalize(ray+1e-4),toSun),0.0);return mix(cool,warm,s*s*s);}\n';

function chunks(T){
  var C=T.ShaderChunk;
  C.fog_pars_vertex='#ifdef USE_FOG\nvarying float vFogDepth;varying vec3 vFogRay;\n#endif';
  C.fog_vertex='#ifdef USE_FOG\nvFogDepth=-mvPosition.z;vFogRay=mvPosition.xyz*mat3(viewMatrix);\n#endif';
  C.fog_pars_fragment='#ifdef USE_FOG\nuniform vec3 fogColor;uniform float fogNear;uniform float fogFar;varying float vFogDepth;varying vec3 vFogRay;\n'+B.hazeGLSL+'#endif';
  C.fog_fragment=['#ifdef USE_FOG','{float hd=fract(fogNear)*vFogDepth;float hz=(1.0-exp(-hd*hd))*0.93;float ha=floor(fogNear)*0.0490873852;',
    'vec3 hw=vec3(floor(fogFar/65536.0),mod(floor(fogFar/256.0),256.0),mod(fogFar,256.0))/255.0;',
    'gl_FragColor.rgb=mix(gl_FragColor.rgb,toonHaze(fogColor,hw,vec2(cos(ha),sin(ha)),vFogRay.xz),hz);}','#endif'].join('\n');
  /* three soft steps of light instead of a smooth falloff */
  C.lights_lambert_pars_fragment=C.lights_lambert_pars_fragment.replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );',
    ['float nl=dot(geometryNormal,directLight.direction);',
     'float dotNL=0.60*smoothstep(-0.03,0.07,nl)+0.40*smoothstep(0.30,0.42,nl);',
     '#ifdef TOON_GLOSS',
     'float gl=smoothstep(0.955,0.975,dot(geometryNormal,normalize(directLight.direction+geometryViewDir)));',
     'reflectedLight.directDiffuse+=gl*directLight.color*float(TOON_GLOSS);',
     '#endif'].join('\n'));
  if(C.lights_lambert_pars_fragment.indexOf('TOON_GLOSS')<0)throw new Error('lambert chunk changed');
  C.lights_lambert_fragment=['LambertMaterial material;','material.diffuseColor=diffuseColor.rgb;','material.specularStrength=0.0;',
    'float upN=dot(normal,viewMatrix[1].xyz);',
    '#if defined(USE_FOG)&&!defined(TOON_FLAT)',
    /* everything standing on the ground is darker at its foot: grounds it for free */
    'material.diffuseColor*=1.0-(1.0-smoothstep(0.0,1.5,vFogRay.y+cameraPosition.y))*0.24*(1.0-smoothstep(0.5,0.9,abs(upN)));',
    '#endif',
    '#ifdef TOON_RIM',
    '{float rf=1.0-saturate(dot(normal,normalize(vViewPosition)));totalEmissiveRadiance+=vec3(1.0,0.80,0.52)*smoothstep(0.60,0.74,rf)*(0.30+0.70*saturate(upN*0.6+0.4))*float(TOON_RIM);}',
    '#endif'].join('\n');
}

B.wrap=function(T){
  if(B.T)return B.T;
  chunks(T);
  var W=Object.assign({},T);
  var flat=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);
  flat.clone=function(){return flat;};flat.needsUpdate=true;flat.userData={flat:true};
  B.flat=flat;
  class Toon extends T.MeshLambertMaterial{
    constructor(p){
      super();this.isToon=true;this.flatShading=false;
      if(p){
        p=Object.assign({},p);
        var g=p.gloss!=null?p.gloss:(p.clearcoat>.3||(p.metalness>.5&&!(p.roughness>.6)))?.22:0;
        delete p.gloss;
        if(p.map===flat)delete p.map;
        if(p.color!=null&&!p.map&&!p.exact){p.color=B.vivid(new T.Color(p.color));}
        delete p.exact;
        this.setValues(p);
        if(g)this.gloss(g);
      }
    }
    gloss(k){this.defines=Object.assign(this.defines||{},{TOON_GLOSS:k.toFixed(2)});this.needsUpdate=true;return this;}
    rim(k){this.defines=Object.assign(this.defines||{},{TOON_RIM:k.toFixed(2)});this.needsUpdate=true;return this;}
    flatten(){this.defines=Object.assign(this.defines||{},{TOON_FLAT:''});this.needsUpdate=true;return this;}
    get emissiveIntensity(){return this._ei==null?1:this._ei;}
    set emissiveIntensity(v){this._ei=v<=0?0:.95*(1-Math.exp(-v*1.15));}
    get map(){return this._map||null;}
    set map(t){this._map=t===flat?null:t;}
    copy(s){super.copy(s);this._ei=s._ei;if(s.defines)this.defines=Object.assign({},s.defines);return this;}
  }
  var off={roughness:1,metalness:0,normalMap:null,roughnessMap:null,metalnessMap:null,aoMap:null,bumpMap:null,bumpScale:1,aoMapIntensity:1,
    normalScale:new T.Vector2(1,1),envMapIntensity:1,envMap:null,clearcoat:0,clearcoatRoughness:0,sheen:0,sheenRoughness:0,sheenColor:new T.Color(0),
    transmission:0,thickness:0,ior:1.5,iridescence:0,specularIntensity:1,specularColor:new T.Color(1,1,1),attenuationColor:new T.Color(1,1,1),attenuationDistance:1,lightMap:null};
  Object.keys(off).forEach(function(k){Object.defineProperty(Toon.prototype,k,{configurable:true,get:function(){return off[k];},set:function(){}});});
  W.MeshStandardMaterial=W.MeshPhysicalMaterial=Toon;
  B.Toon=Toon;
  /* one colour, exactly as given: for everything painted from the palette */
  B.mats={};
  B.paint=function(hex,o){
    var k=hex+JSON.stringify(o||0);
    return B.mats[k]||(B.mats[k]=new Toon(Object.assign({color:hex,exact:true},o)));
  };
  B.vertexMat=function(){return B.mats.v||(B.mats.v=new Toon({color:0xffffff,exact:true,vertexColors:true}));};
  return B.T=W;
};
})();
