import * as THREE from 'three';
import { OutlinePass } from 'three/addons/postprocessing/OutlinePass.js';
import { attachHoverOutline } from './hover-outline';

describe('attachHoverOutline', () => {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera();
  const size = new THREE.Vector2(10, 10);
  const renderer = {} as THREE.WebGLRenderer;
  const buffer = {} as THREE.WebGLRenderTarget;

  it('draws the hover outline after the selection one and only the last one to screen', () => {
    const selection = new OutlinePass(size, scene, camera);
    const calls: string[] = [];
    vi.spyOn(selection, 'render').mockImplementation(() => {
      calls.push(`selection:${selection.renderToScreen}`);
    });
    const hover = attachHoverOutline(selection, scene, camera, size);
    vi.spyOn(hover.pass, 'render').mockImplementation(() => {
      calls.push(`hover:${hover.pass.renderToScreen}`);
    });

    selection.renderToScreen = true;
    selection.render(renderer, buffer, buffer, 0, false);

    expect(calls).toEqual(['selection:false', 'hover:true']);
    expect(selection.renderToScreen).toBe(true);
  });

  it('resizes with the selection pass and restores it when detached', () => {
    const selection = new OutlinePass(size, scene, camera);
    const originalRender = selection.render;
    const hover = attachHoverOutline(selection, scene, camera, size);
    const resize = vi.spyOn(hover.pass, 'setSize');

    selection.setSize(20, 30);
    expect(resize).toHaveBeenCalledWith(20, 30);

    hover.detach();
    expect(selection.render).toBe(originalRender);
  });
});
