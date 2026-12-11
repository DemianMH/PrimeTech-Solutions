import { Color, LinearFilter, LinearMipmapLinearFilter, Mesh, PlaneGeometry, ShaderMaterial, SRGBColorSpace, Texture, TextureLoader, type WebGLRenderer } from "three";

/** Pantalla curva con la captura completa de un sitio; `bajar` la recorre de arriba a abajo. */
export class Pantalla {
  malla: Mesh<PlaneGeometry, ShaderMaterial>;
  lista = false;
  private pedida = false;

  constructor(public src: string, public ancho: number, public alto: number, tono: string) {
    const g = new PlaneGeometry(ancho, alto, 32, 1);
    this.malla = new Mesh(
      g,
      new ShaderMaterial({
        transparent: true,
        uniforms: {
          mapa: { value: null as Texture | null },
          hay: { value: 0 },
          tono: { value: new Color(tono) },
          bajar: { value: 0 },
          ventana: { value: 1 },
          luz: { value: 1 },
          alfa: { value: 1 },
          curva: { value: 0.035 },
          tam: { value: [ancho, alto] },
          barra: { value: ancho > alto ? 0.24 : 0 },
        },
        vertexShader: `uniform float curva; varying vec2 vUv; void main(){ vUv=uv; vec3 p=position; p.z+=curva*p.x*p.x; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
        fragmentShader: `uniform sampler2D mapa; uniform vec3 tono; uniform float hay,bajar,ventana,luz,alfa,barra; uniform vec2 tam; varying vec2 vUv;
          float caja(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))-r; }
          void main(){
            vec2 p=(vUv-.5)*tam; float r=tam.x>tam.y?.16:.28;
            float d=caja(p,tam*.5,r); float a=1.-smoothstep(-fwidth(d),0.,d);
            float alto=tam.y-barra; float y=(tam.y*.5-barra-p.y)/alto;
            vec2 uv=vec2(vUv.x, 1.-(bajar*(1.-ventana)+y*ventana));
            vec3 c=mix(tono, texture2D(mapa,uv).rgb, hay);
            if(y<0.){ c=vec3(1.); for(int i=0;i<3;i++){ float q=length(p-vec2(-tam.x*.5+.2+float(i)*.15, tam.y*.5-barra*.5)); vec3 k=i==0?vec3(1.,.1,.08):i==1?vec3(1.,.58,.02):vec3(.03,.63,.25); c=mix(k,c,smoothstep(.04,.04+fwidth(q),q)); } }
            c*=luz; gl_FragColor=vec4(c,a*alfa);
            #include <colorspace_fragment>
          }`,
      }),
    );
  }

  cargar(cargador: TextureLoader, renderer: WebGLRenderer) {
    if (this.pedida) return;
    this.pedida = true;
    cargador.load(this.src, (t) => this.poner(t, renderer));
  }

  poner(t: Texture, renderer: WebGLRenderer) {
    t.colorSpace = SRGBColorSpace;
    t.minFilter = LinearMipmapLinearFilter;
    t.magFilter = LinearFilter;
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const img = t.image as HTMLImageElement;
    const u = this.malla.material.uniforms;
    const visible = (this.alto - u.barra.value) / this.ancho;
    u.mapa.value = t;
    u.ventana.value = Math.min(1, visible / (img.height / img.width));
    u.hay.value = 1;
    renderer.initTexture(t);
    this.lista = true;
  }

  soltar() {
    (this.malla.material.uniforms.mapa.value as Texture | null)?.dispose();
  }
}
