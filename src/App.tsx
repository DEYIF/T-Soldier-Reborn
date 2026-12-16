import { Canvas } from '@react-three/fiber';
import { useInputController } from './game/useInputController';
import { GameWorld } from './scene/GameWorld';
import { GameHUD } from './components/GameHUD';
import { Overlays } from './components/Overlays';

export function App() {
  const keysRef = useInputController();

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-slate-950">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ fov: 32, near: 0.5, far: 80, position: [6, 10.5, 13] }}
      >
        <GameWorld keysRef={keysRef} />
      </Canvas>

      <GameHUD />
      <Overlays />
    </div>
  );
}

export default App;
