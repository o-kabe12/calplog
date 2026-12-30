"use client";
import * as Dialog from "@radix-ui/react-dialog";
import * as Tabs from "@radix-ui/react-tabs";
import { type ReactElement, type ReactNode, createContext, useContext } from "react";
import { Button } from "./controls";

type Theme = "system" | "light" | "dark";
const ThemeContext = createContext<Theme>("system");
export function Surface({ theme = "system", children }: { theme?: Theme; children: ReactNode }) {
  return (
    <ThemeContext.Provider value={theme}>
      <div className="cp-ui" data-theme={theme}>
        {children}
      </div>
    </ThemeContext.Provider>
  );
}
export function Overlay({
  kind = "dialog",
  title,
  description,
  trigger,
  children,
}: {
  kind?: "dialog" | "sheet";
  title: string;
  description: string;
  trigger: ReactElement;
  children: ReactNode;
}) {
  const theme = useContext(ThemeContext);
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>{trigger}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="cp-backdrop" />
        <Dialog.Content className="cp-ui cp-modal" data-theme={theme} data-kind={kind}>
          <div className="flex items-center justify-between gap-2">
            <Dialog.Title className="text-xl font-bold">{title}</Dialog.Title>
            <Dialog.Close asChild>
              <Button tone="text">{kind === "sheet" ? "完了" : "閉じる"}</Button>
            </Dialog.Close>
          </div>
          <Dialog.Description className="sr-only">{description}</Dialog.Description>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
export const CloseOverlay = Dialog.Close;
export function EntryTabs({ search, direct }: { search: ReactNode; direct: ReactNode }) {
  return (
    <Tabs.Root defaultValue="search" className="mt-4">
      <Tabs.List aria-label="食事の入力方法" className="cp-options">
        <Tabs.Trigger value="search">食材を検索</Tabs.Trigger>
        <Tabs.Trigger value="direct">直接入力</Tabs.Trigger>
      </Tabs.List>
      <Tabs.Content className="mt-5" value="search">
        {search}
      </Tabs.Content>
      <Tabs.Content className="mt-5" value="direct">
        {direct}
      </Tabs.Content>
    </Tabs.Root>
  );
}
