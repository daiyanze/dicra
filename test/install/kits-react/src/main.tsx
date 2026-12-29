/** dicranum beside antd, the two libraries under shadcn's components, and form libraries: the samples of KITS.md, walked through by shared/kits.ts. */
import "dicranum/shapes/data.css";
import "dicranum/themes/soft.css";
import "./shadcn-vars.css";
import "./uses/shadcn.css";
import { Dialog as Base } from "@base-ui/react/dialog";
import { Button, ConfigProvider, Modal, theme } from "antd";
import { Dialog as Radix } from "radix-ui";
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { MultiSelect } from "dicranum/react";
import { dialog, form, same, walk } from "../../shared/kits";
import { DicranumColours } from "./uses/antd-colours";
import { AntdReportForm } from "./uses/antd-form";
import { NameForm } from "./uses/formik";
import { ReportForm } from "./uses/react-hook-form";
import { StatusForm } from "./uses/tanstack-form";

const kinds = [{ value: "paid", label: "Paid" }, { value: "open", label: "Open" }];
const Status = () => <MultiSelect label="Status" items={kinds} />;
let sent = "", dress!: (antd: boolean) => void;
const send = (v: unknown) => { sent = JSON.stringify(v); };

function App() {
  const [open, setOpen] = useState(false), [antd, setAntd] = useState(false);
  dress = setAntd;
  return <ConfigProvider theme={{ algorithm: theme.darkAlgorithm }}>
    {antd && <DicranumColours dark />}
    <Button onClick={() => setOpen(true)}>antd</Button>
    <Modal open={open} onCancel={() => setOpen(false)} footer={null} title="Orders"><div data-kit="antd"><Status /></div></Modal>
    <Radix.Root><Radix.Trigger>radix</Radix.Trigger><Radix.Portal><Radix.Content data-kit="radix" aria-describedby={undefined}>
      <Radix.Title>Orders</Radix.Title><Status /></Radix.Content></Radix.Portal></Radix.Root>
    <Base.Root><Base.Trigger>base</Base.Trigger><Base.Portal><Base.Popup data-kit="base"><Base.Title>Orders</Base.Title><Status /></Base.Popup></Base.Portal></Base.Root>
    <div id="rhf"><ReportForm send={send} /></div>
    <div id="tanstack"><StatusForm send={send} /></div>
    <div id="formik"><NameForm send={send} /></div>
    <div id="antd-form"><AntdReportForm send={send} /></div>
    <output id="colour" className="ui-page" />
  </ConfigProvider>;
}
createRoot(document.getElementById("app")!).render(<App />);

const colour = () => getComputedStyle(document.getElementById("colour")!).backgroundColor,
  tick = () => new Promise((r) => setTimeout(r, 100));
void walk(async () => {
  await tick();
  for (const kit of ["antd", "radix", "base"]) await dialog(kit);
  for (const id of ["rhf", "tanstack", "antd-form"]) { sent = ""; await form(id, () => sent); }

  const name = document.querySelector<HTMLInputElement>("#formik input")!;
  name.focus();
  name.blur();
  await tick();
  same("formik, left empty", document.getElementById("name-error")!.textContent, "Write a name");
  same("formik, marked", name.getAttribute("aria-invalid"), "true");

  same("shadcn's light", colour(), "oklch(1 0 0)");
  document.documentElement.classList.add("dark");
  same("shadcn's dark", colour(), "oklch(0.145 0 0)");
  dress(true);
  await tick();
  same("antd's dark", colour(), "rgb(20, 20, 20)");
  dress(false);
  await tick();
  same("shadcn's again", colour(), "oklch(0.145 0 0)");
});
