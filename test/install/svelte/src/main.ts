import "dicranum/shapes/data.css";
import "dicranum/shapes/extras.css";
import "dicranum/shapes/ai.css";
import "dicranum/themes/soft.css";
import { mount } from "svelte";
import App from "./App.svelte";

mount(App, { target: document.getElementById("app")! });
