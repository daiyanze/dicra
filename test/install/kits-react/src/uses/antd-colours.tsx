import { theme } from "antd";
import { useLayoutEffect } from "react";

/** dicranum in the colours of the antd theme around it. Put it once in the page, inside <ConfigProvider>: <DicranumColours dark={dark} /> */
export function DicranumColours({ dark = false }: { dark?: boolean }) {
  const { token: t } = theme.useToken();
  useLayoutEffect(() => {
    const px = (n: number) => `${n}px`;
    const set: Record<string, string> = {
      "--ui-bg": t.colorBgContainer,
      "--ui-surface": t.colorFillAlter,
      "--ui-raised": t.colorBgElevated,
      "--ui-field": t.colorBgContainer,
      "--ui-field-hover": t.colorFillTertiary,
      "--ui-fg": t.colorText,
      "--ui-muted": t.colorTextSecondary,
      "--ui-line": t.colorBorderSecondary,
      "--ui-edge": `1px solid ${t.colorBorder}`,
      "--ui-accent": t.colorPrimary,
      "--ui-on-accent": t.colorTextLightSolid,
      "--ui-focus": t.colorPrimary,
      "--ui-hover": t.colorFillTertiary,
      "--ui-selected": t.colorPrimaryBg,
      "--ui-bad": t.colorError,
      "--ui-font": t.fontFamily,
      "--ui-text-md": px(t.fontSize),
      "--ui-control-h": px(t.controlHeight),
      "--ui-r-sm": px(t.borderRadiusSM),
      "--ui-r-md": px(t.borderRadius),
      "--ui-r-lg": px(t.borderRadiusLG),
      "--cmb-r": px(t.borderRadiusLG),
      "--chip-r": px(t.borderRadiusSM),
      "--tbl-r": px(t.borderRadiusLG),
      "--tbl-btn-r": px(t.borderRadius),
      "--tbl-field-border": `1px solid ${t.colorBorder}`,
    };
    const { style, dataset } = document.documentElement;
    dataset.theme = dark ? "dark" : "light";
    for (const [k, v] of Object.entries(set)) style.setProperty(k, v);
    return () => {
      delete dataset.theme;
      for (const k of Object.keys(set)) style.removeProperty(k);
    };
  }, [t, dark]);
  return null;
}
