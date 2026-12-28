import "dicra/shapes/data.css";
import "dicra/shapes/ai.css";
import "dicra/themes/soft.css";
import { mount } from "svelte";
import App from "./App.svelte";

mount(App, { target: document.getElementById("app")! });
