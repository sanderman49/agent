import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";

const permissionPackage = "npm:@gotgenes/pi-permission-system";

export default function (pi: ExtensionAPI) {
  async function openAutoApprove(ctx: ExtensionContext): Promise<void> {
    if (ctx.mode !== "tui") {
      ctx.ui.notify("Use /permission-system:auto-approve on, off, or status.", "warning");
      return;
    }
    if (!ctx.isIdle()) {
      ctx.ui.notify("Wait for Pi to finish before opening auto-approve settings.", "warning");
      return;
    }

    const command = pi.getCommands().find(({ name, source, sourceInfo }) =>
      source === "extension" &&
      (name === "permission-system" || /^permission-system:\d+$/.test(name)) &&
      sourceInfo.scope === "user" &&
      (sourceInfo.source === permissionPackage || sourceInfo.source.startsWith(`${permissionPackage}@`)),
    );
    if (!command) {
      ctx.ui.notify("Cannot find the installed pi-permission-system settings command.", "warning");
      return;
    }

    // The first row toggles the package's live session state. It writes no config.
    pi.sendUserMessage(`/${command.name}`, { expandPromptTemplates: true });
  }

  const description = "Open permission settings to toggle session auto-approve";
  pi.registerShortcut("ctrl+/", { description, handler: openAutoApprove });
  pi.registerCommand("auto-approve", {
    description,
    handler: (_args, ctx) => openAutoApprove(ctx),
  });
}
