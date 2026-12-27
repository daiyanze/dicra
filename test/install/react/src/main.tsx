import "dicra/shapes/all.css";
import "dicra/themes/soft.css";
import { useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { draw } from "../../shared/table";

function App() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => draw(box.current!), []);
  return <div ref={box} />;
}
createRoot(document.getElementById("app")!).render(<App />);
