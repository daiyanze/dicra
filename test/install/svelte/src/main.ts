import "dicra/shapes/all.css";
import "dicra/themes/soft.css";
import { mount } from "svelte";
import App from "./App.svelte";

mount(App, { target: document.getElementById("app")! });
