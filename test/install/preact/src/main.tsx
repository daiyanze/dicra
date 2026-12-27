import "dicra/shapes/all.css";
import "dicra/themes/soft.css";
import { render } from "preact";
import { useEffect, useRef } from "preact/hooks";
import { draw } from "../../shared/table";

function App() {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => draw(box.current!), []);
  return <div ref={box} />;
}
render(<App />, document.getElementById("app")!);
