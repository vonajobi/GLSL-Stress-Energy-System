import { Canvas } from '@react-three/fiber'
import EnergyPlane from './components/plane'

// import './App.css'

function App() {


  return (
    <Canvas style={{width:'100vw', height:'100vh'}} orthographic camera={{ position: [0, 0, 1] }}>
      <EnergyPlane/>
    </Canvas>

      
  )
}

export default App
