import "./legacy-app.js";
import { HouseScene, type HouseSceneState, type SceneEstimate } from "./scene/house-scene";

const host = document.querySelector<HTMLElement>("#house3d");
const status = document.querySelector<HTMLElement>("#sceneStatus");

if (!host || !status) {
  throw new Error("No se encontró el contenedor requerido para la escena 3D.");
}

try {
  const houseScene = new HouseScene(host);
  const listeners = new AbortController();
  window.addEventListener("obraar:state", event => {
    houseScene.update((event as CustomEvent<HouseSceneState>).detail);
  }, { signal: listeners.signal });
  window.addEventListener("obraar:estimate", event => {
    houseScene.updateEstimate((event as CustomEvent<SceneEstimate>).detail);
  }, { signal: listeners.signal });
  window.dispatchEvent(new Event("obraar:request-estimate"));
  window.dispatchEvent(new Event("obraar:request-state"));
  const dispose = (): void => {
    listeners.abort();
    houseScene.dispose();
  };
  window.addEventListener("beforeunload", dispose, { once: true });
  if (import.meta.hot) {
    import.meta.hot.dispose(dispose);
  }
} catch (error) {
  console.error("No se pudo iniciar el modelo 3D de ObraAR.", error);
  status.textContent = "No se pudo iniciar la escena 3D. Actualiza el navegador o verifica la compatibilidad WebGL.";
}
