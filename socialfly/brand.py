"""Turns a clean Postiz checkout into SocialFLy. Run from the repo root: python3 socialfly/brand.py
Stops with an error when upstream changed something it relies on, so an update never ships half branded.
Internal names nobody sees (POSTIZ_* variables, x-postiz-* headers, package names, translation keys) stay,
so upstream fixes keep merging. LICENSE and copyright notices are never touched."""
import json
import re
import shutil
import subprocess
from pathlib import Path

NAME = "SocialFLy"
SITE = "https://socialfly.site"
SOURCE = "https://github.com/insym-io/socialfly-app/tree/socialfly"
WEB = Path("apps/frontend")
UI = WEB / "src/components"
NEST = Path("libraries/nestjs-libraries/src")
REACT = Path("libraries/react-shared-libraries/src")
HERE = Path("socialfly")
ROOTS = [WEB / "src", Path("apps/backend/src"), Path("apps/orchestrator/src"), *sorted(Path("libraries").glob("*/src"))]


def edit(path, *pairs):
    """Exact replacements, each must be found."""
    text = path.read_text()
    for old, new in pairs:
        if old not in text:
            raise SystemExit(f"{path}: not found, check upstream: {old[:90]!r}")
        text = text.replace(old, new)
    path.write_text(text)


def cut(path, pattern, new="", count=1):
    """Regex replacement that must match exactly `count` times."""
    text, n = re.subn(pattern, lambda _: new, path.read_text(), flags=re.S)
    if n != count:
        raise SystemExit(f"{path}: {n} matches instead of {count}, check upstream: {pattern[:90]!r}")
    path.write_text(text)


# ---------------------------------------------------------------- tracking
# Pixels, analytics, ad-click cookies, attribution, newsletter: gone, whatever the environment says.
(UI / "layout/dubAnalytics.tsx").write_text(
    "export const useDubClickId = (): string | undefined => undefined;\n")
(UI / "layout/x.pixel.component.tsx").write_text(
    "export const useXClickId = (): string | undefined => undefined;\n")
(UI / "layout/linkedin.pixel.component.tsx").write_text(
    "export const useLinkedInClickId = (): string | undefined => undefined;\n")
(UI / "layout/facebook.component.tsx").unlink()
(UI / "layout/gtm.component.tsx").unlink()
(UI / "auth/attribution.component.tsx").write_text("""import { useCallback } from 'react';

export const useAttribution = () => {
  return useCallback((): Record<string, string> => ({}), []);
};
""")
Path("libraries/helpers/src/utils/use.fire.events.ts").write_text("""import { useCallback } from 'react';

export const useFireEvents = () => {
  return useCallback((name: string, props?: any) => {}, []);
};
""")
Path("libraries/helpers/src/utils/utm.saver.tsx").write_text("export const useUtmUrl = () => '';\n")
(REACT / "helpers/use.track.tsx").write_text("""import { TrackEnum } from '@gitroom/nestjs-libraries/user/track.enum';
import { useCallback } from 'react';

export const usePixelsEnabled = () => false;

export const usePixelEvent = () => {
  return useCallback(
    (
      track: TrackEnum,
      additional: Record<string, any> | undefined,
      eventId: string
    ) => {},
    []
  );
};

export const useTrack = () => {
  return useCallback(
    async (track: TrackEnum, additional?: Record<string, any>) => {},
    []
  );
};
""")
(NEST / "track/track.service.ts").write_text("""import { Injectable } from '@nestjs/common';
import { Request, Response } from 'express';
import { makeId } from '@gitroom/nestjs-libraries/services/make.is';
import { PixelEvent } from '@gitroom/nestjs-libraries/track/pixel.provider.interface';

// SocialFLy tracks nobody: no visitor cookie, nothing sent to an ad platform
@Injectable()
export class TrackService {
  identify(req: Request, res: Response, body: Record<string, any>) {
    return {
      uniqueId: makeId(10),
      identifiers: {} as Record<string, string | undefined>,
    };
  }

  async track(event: PixelEvent) {}
}
""")
(NEST / "newsletter/newsletter.service.ts").write_text("""export class NewsletterService {
  static async register(email: string) {}
}
""")
cut(Path("apps/backend/src/api/routes/auth.controller.ts"),
    r"params: this\._attributionService\.queryParams\(\)", "params: [] as string[]")

app = WEB / "src/app/(app)/layout.tsx"
cut(app, r"import (?:PlausibleProvider|UtmSaver|Script|\{ Fragment \}|\{ (?:DubAnalytics|FacebookComponent|XPixelComponent"
         r"|LinkedInPixelComponent|GoogleTagManagerComponent) \}) from [^\n]*\n", count=9)
cut(app, r"  const Plausible = .*?: Fragment;\n")
cut(app, r"        \{!!process\.env\.DATAFAST_WEBSITE_ID && \(.*?\n        \)\}\n")
cut(app, r"            <DubAnalytics />.*?<LayoutContext>\n\s*<UtmSaver />\n\s*\{children\}\n\s*</LayoutContext>\n\s*</Plausible>",
    "            <LayoutContext>{children}</LayoutContext>")
for name in ("(extension)", "(provider)"):
    layout = WEB / f"src/app/{name}/layout.tsx"
    cut(layout, r"import UtmSaver [^\n]*\n")
    cut(layout, r"\n\s*<UtmSaver />")
for path in (app, WEB / "src/app/(extension)/layout.tsx", WEB / "src/app/(provider)/layout.tsx"):
    cut(path, r"dub=\{[^\n]*\}\n", "dub={false}\n")
    cut(path, r"facebookPixel=\{[^\n]*\}\n", 'facebookPixel=""\n')
    cut(path, r"xPixel=\{[^\n]*\}\n", 'xPixel=""\n')
    cut(path, r"xPixelEvents=\{[^\n]*\}\n", 'xPixelEvents=""\n')
    cut(path, r"linkedinPixel=\{[^\n]*\}\n", 'linkedinPixel=""\n')
    cut(path, r"linkedinPixelEvents=\{.*?\n\s*\}\n", 'linkedinPixelEvents=""\n')
cut(app, r"\s*googleAdsId=\{[^\n]*\}\n\s*googleAdsTrialTracking=\{[^\n]*\}")
shell = UI / "new-layout/layout.component.tsx"
cut(shell, r"import \{ TrialTracker \}[^\n]*\n")
cut(shell, r"\n\s*<TrialTracker />")
auth = WEB / "src/app/(app)/auth/layout.tsx"
cut(auth, r"import \{ AttributionComponent \}[^\n]*\n")
cut(auth, r"\n\s*<AttributionComponent />")

# ---------------------------------------------------------------- Postiz's own services
# The directory connectors, the CLI, the skill, the n8n node, the docs site, the browser extension, the
# affiliate programme and Trustpilot all belong to Postiz and lead there, so they go.
api = UI / "public-api/public.component.tsx"
DOCS = r"\n[ ]*<a\n(?:(?!</a>).)*?href=\"(?:https://docs\.postiz\.com|https://www\.npmjs\.com/package/n8n-nodes-postiz)(?:(?!</a>).)*?</a>"
cut(api, r"export const localCliSteps = .*?(?=const PublicApiContent = )")
cut(api, r"\n\s*<CliSection [^\n]*/>\n")
cut(api, DOCS, count=3)
cut(api, r"https://(?:claude\.ai/directory|chatgpt\.com/plugins|cursor\.com/marketplace|x\.ai/bot/plugin)/[^']*", count=4)
cut(api, r"const officialConnectors = billingEnabled \|\| isSelfHosted;", "const officialConnectors: boolean = false;")
cut(api, r"\n\s*\.\.\.Object\.keys\(chatOnlyMcpClients\),")
cut(api, r"'Install the Postiz CLI with[^\n]*',", "'Connect to the MCP server with your API key.',")
api.write_text(re.sub(r"\bpostiz\b(?!\.com|/|_)", "socialfly", api.read_text()))
cut(UI / "developer/developer.component.tsx", DOCS, count=2)

onboarding = UI / "onboarding/onboarding.modal.tsx"
cut(onboarding, r"\n\s*localCliSteps,")
cut(onboarding, r"const cliCommands = [^\n]*\n")
cut(onboarding, r"  const cliSection = \(.*?\n  \);\n")
cut(onboarding, r"<div className=\"grid grid-cols-2 gap-\[16px\]\">\s*\{mcpSection\}\s*\{cliSection\}\s*</div>", "{mcpSection}")
cut(onboarding, r"const officialConnectors = billingEnabled \|\| isSelfHosted;", "const officialConnectors: boolean = false;")
cut(onboarding, r"\{\[\.\.\.onboardingAgents, otherTab, apiTab\]",
    "{[\n              ...onboardingAgents.filter((item) => item !== 'Grok Bot'),\n              otherTab,\n              apiTab,\n            ]")
# the documentation card above the API key
cut(onboarding, r"(?<=  const apiSection = \(\n    <>\n).*?(?=      <div className=\"bg-newBgColorInnerInner rounded-\[12px\] border border-newBorder overflow-hidden\">)")
# step 3 is Postiz's own YouTube tutorial
cut(onboarding, r"\n\s*t\('watch_tutorial', 'Watch Tutorial'\),")
cut(onboarding, r"onNext=\{\(\) => setStep\(3\)\}", "onNext={onClose}")
cut(onboarding, r"\n\s*\{step === 3 && \(.*?\n            \)\}")
cut(onboarding, r"const OnboardingStep3: FC<.*?\n\};\n")

cut(UI / "layout/top.menu.tsx", r"    \{\n      name: t\('affiliate', 'Affiliate'\),.*?requireBilling: true,\n    \},\n")
(UI / "layout/chrome.extension.component.tsx").write_text("export const ChromeExtensionComponent = (): null => null;\n")
# Skool only works through Postiz's browser extension
manager = NEST / "integrations/integration.manager.ts"
cut(manager, r"\n\s*new SkoolProvider\(\),")
cut(manager, r"import \{ SkoolProvider \}[^\n]*\n")
cut(UI / "launches/add.provider.component.tsx", r"https://chromewebstore\.google\.com/detail/postiz/[^']*", SITE)
edit(UI / "launches/add.provider.component.tsx", ("postiz://integrations", "socialfly://integrations"))
edit(Path("apps/backend/src/api/routes/auth.controller.ts"), ("postiz://auth/callback", "socialfly://auth/callback"))
cut(NEST / "database/prisma/users/users.service.ts",
    r"url: process\.env\.STRIPE_PUBLISHABLE_KEY\s*\? 'https://www\.trustpilot\.com/evaluate/postiz\.com'\s*: '',", "url: '',")
edit(WEB / "next.config.js", (" https://docs.postiz.com", ""),
     ("productionBrowserSourceMaps: true", "productionBrowserSourceMaps: false"),
     ("    disable: false,", "    disable: true,"))
for tool in ("upload.widget.tool.ts", "upload.from.url.tool.ts"):
    cut(NEST / "chat/tools" / tool,
        r"the Postiz CLI \(postiz upload, https://docs\.postiz\.com/cli/introduction\) or the public API "
        r"\(POST /public/v1/upload with an API key, https://docs\.postiz\.com/public-api/introduction\)",
        "the public API (POST /public/v1/upload with an API key)", count=1 if "widget" in tool else 2)
edit(NEST / "chat/tools/upload.from.url.tool.ts", ("the Postiz CLI (postiz upload) or ", ""))
edit(NEST / "chat/tools/media.status.tool.ts", (" or the Postiz CLI (postiz upload)", ""))

# ---------------------------------------------------------------- claims that are Postiz's, not ours
cut(auth, r'<div className="text-center">\s*Over .*?</div>\s*<TestimonialComponent />', f'''<div className="text-center">
            Plan and publish your social posts
            <br />
            from one calendar
          </div>
          <div className="mt-auto pb-[24px] text-[13px] text-[#A3A3A3]">
            Open source under AGPL-3.0.{{' '}}
            <a className="underline" href="{SOURCE}">
              Source code
            </a>
          </div>''')
cut(auth, r"import \{ TestimonialComponent \}.*?;\n")
for path in (UI / "auth/testimonial.component.tsx", UI / "auth/testimonial.tsx", REACT / "helpers/testomonials.tsx"):
    path.unlink()
billing = UI / "billing/first.billing.component.tsx"
cut(billing, r"  const showYouTube = .*?\n  \};\n")
cut(billing, r"\{t\('billing_join_over', 'Join Over'\)\}.*?'Postiz To Grow Their Social Presence'\s*\)\}",
    "{t(\n            'billing_headline',\n            'Plan and publish your social posts from one calendar'\n          )}")
cut(billing, r"\n        <div className=\"flex\" onClick=\{showYouTube\}>.*?</div>\n          </div>\n        </div>")
cut(UI / "new-layout/billing.after.tsx",
    r"\{t\(\s*'join_10000_entrepreneurs_who_use_postiz',.*?\)\}\s*<br />\s*")
faq = UI / "billing/faq.component.tsx"
cut(faq, r"    \{\n      title: t\(\n        'faq_can_i_trust_postiz_gitroom'.*?\n    \},\n")

# ---------------------------------------------------------------- links and addresses
edit(UI / "auth/register.tsx", ("https://postiz.com/terms", f"{SITE}/terms"), ("https://postiz.com/privacy", f"{SITE}/privacy"))
edit(NEST / "database/prisma/agencies/agencies.service.ts",
     ("nevo@postiz.com", "contact@socialfly.site"), ("https://postiz.com", SITE))
edit(NEST / "database/prisma/organizations/organization.repository.ts", ("@postiz.com", "@socialfly.site"))
edit(NEST / "services/stripe.service.ts", ("@postiz.com", "@socialfly.site"))
for name in ("wordpress", "tumblr"):
    edit(NEST / f"integrations/social/{name}.provider.ts", ("https://postiz.com", SITE))
edit(UI / "webhooks/webhooks.tsx", ("https://uploads.gitroom.com/F6LSCD8wrrQ.jpeg", "https://app.socialfly.site/favicon.png"))

# ---------------------------------------------------------------- logos
(UI / "new-layout/logo.tsx").write_text("""'use client';

export const Logo = () => {
  return (
    <img
      src="/brand.svg"
      width="44"
      height="44"
      alt="SocialFLy"
      className="mt-[8px] min-w-[44px] rounded-[10px]"
    />
  );
};
""")
(UI / "ui/logo-text.component.tsx").write_text("""import React from 'react';

export const LogoTextComponent = () => {
  return (
    <div className="flex items-center gap-[10px] text-[24px] font-[700]">
      <img
        src="/brand.svg"
        width="33"
        height="33"
        alt=""
        className="rounded-[8px]"
      />
      SocialFLy
    </div>
  );
};
""")
edit(UI / "launches/connect.link.tsx", ("/postiz.svg", "/brand.svg"))
edit(WEB / "src/app/(app)/(preview)/p/[id]/page.tsx", ("/postiz.svg", "/brand.svg"))
public = WEB / "public"
for name in ("postiz.svg", "postiz-text.svg", "postiz-fav.png", "logo.svg", "logo-text.svg"):
    (public / name).unlink()
shutil.copy(HERE / "icon.svg", public / "brand.svg")
shutil.copy(HERE / "icon-256.png", public / "favicon.png")
shutil.copy(HERE / "favicon.ico", public / "favicon.ico")

# ---------------------------------------------------------------- colours: Postiz purple and pink to our blue
COLOURS = {}
for new, olds in {
    "1f5eff": "612bd3 612ad5 7640e0 aa0fa4 ff3ea2 3900b2",
    "174ad1": "5520cb 5826c2 5720cb 662fda 5023b8",
    "3b74ff": "7b3ff2 7236f1 7950f2 7c3aff 832ad5 622aff 622ff6 d82d7e",
    "5c8aff": "8155dd 8b5cf6 8c66ff 9d6eff",
    "7fa6ff": "fc69ff ae8afc a78bfa",
    "b9ccff": "b69dec c4b5fd cebdf2",
    "dfe8ff": "e7ddfe dacbfb",
    "10265e": "291259 2d1b57",
}.items():
    COLOURS.update(dict.fromkeys(olds.split(), new))
colour = re.compile("#(" + "|".join(COLOURS) + r")\b", re.I)
colours = 0
files = [p for root in (WEB / "src", REACT) for p in root.rglob("*") if p.suffix in (".tsx", ".ts", ".scss", ".css")]
for path in files + sorted(public.glob("*.svg")):
    text = path.read_text()
    new, n = colour.subn(lambda m: "#" + COLOURS[m[1].lower()], text)
    new = new.replace("rgba(97, 43, 211", "rgba(31, 94, 255")
    if new != text:
        path.write_text(new)
        colours += n
if colours < 200:
    raise SystemExit(f"only {colours} colours found, check upstream")

# ---------------------------------------------------------------- every text that says Postiz
WORD = re.compile(r"\b(?:Postiz|Gitroom)(?![A-Za-z])")
texts = 0
for path in (p for root in ROOTS for p in root.rglob("*") if p.suffix in (".ts", ".tsx")):
    lines = path.read_text().split("\n")
    for i, line in enumerate(lines):
        if re.match(r"\s*(//|\*|/\*|import )", line):
            continue
        lines[i], n = WORD.subn(NAME, line)
        texts += n
    path.write_text("\n".join(lines))
edit(UI / "launches/web3/providers/moltbook.provider.tsx", ("MyPostizAgent", f"My{NAME}Agent"))
edit(UI / "oauth/self.hosted.component.tsx", ("postiz.example.com", "socialfly.example.com"))
edit(NEST / "chat/mcp.relay.service.ts", ("postiz.example.com", "socialfly.example.com"))

translated = 0
for path in (REACT / "translation/locales").glob("*/translation.json"):
    # line by line, so the rest of the file stays byte for byte as upstream has it
    text = path.read_text()
    keys = list(json.loads(text))
    lines = text.split("\n")
    for i, line in enumerate(lines):
        pair = re.match(r'(\s*"[^"]+":)(.*)$', line)
        if pair:
            value, n = re.subn(r"Postiz|Gitroom|পোস্টিজ|פוסטיז", NAME, pair[2])
            value = value.replace("https://github.com/gitroomhq/postiz-app", SOURCE)
            lines[i] = pair[1] + value
            translated += n
    path.write_text("\n".join(lines))
    if list(json.loads(path.read_text())) != keys:
        raise SystemExit(f"{path}: translation keys changed")
if texts < 90 or translated < 300:
    raise SystemExit(f"only {texts} texts and {translated} translations found, check upstream")

# ---------------------------------------------------------------- only what works here
# Nothing on screen that is not set up on our server: Google sign-in needs its own keys, the Agent an AI key.
edit(UI / "layout/top.menu.tsx", ("      name: 'Agent',\n", "      name: 'Agent',\n      hide: true,\n"))
cut(UI / "auth/login.tsx", r'          <div className="text-\[14px\] mt-\[32px\] mb-\[12px\]">\s*\{t\(\'continue_with\'.*?<div className="px-\[16px\]">\{t\(\'or\', \'or\'\)\}</div>\s*</div>\s*</div>\n',
    '          <div className="flex flex-col mt-[32px]">\n')
cut(UI / "auth/register.tsx", r'          <div className="text-\[14px\] mt-\[32px\] mb-\[12px\]">\s*\{t\(\'continue_with\'.*?<div className="px-\[16px\]">\{t\(\'or\', \'or\'\)\}</div>\s*</div>\s*</div>\s*\)\}\n',
    '          <div className="flex flex-col text-[14px] mt-[32px]">\n')

# The AI features need an AI key we do not have: one switch turns them off, the chat bubble and the designer go too.
edit(UI / "layout/user.context.tsx", ("        tier: pricing[user.tier],\n", "        tier: { ...pricing[user.tier], ai: false },\n"))
cut(UI / "new-launch/manage.modal.tsx", r"      <CopilotPopup\n.*?\n      />\n", "")
cut(UI / "new-launch/manage.modal.tsx", r"import \{ CopilotPopup \} from '@copilotkit/react-ui';\n", "")
cut(UI / "media/media.component.tsx",
    r"                <div\n                  onClick=\{designMedia\}.*?\{t\('design_media', 'Design Media'\)\}\n                    </div>\n                  </div>\n                </div>\n\n", "")

# "All" in the list means all: Postiz left out every post whose time has passed, the published and the failed ones.
POSTS = Path("libraries/nestjs-libraries/src/database/prisma/posts/posts.repository.ts")
edit(POSTS,
     ("      stateFilter === 'published' ? 'desc' : 'asc';\n", "      stateFilter === 'published' || stateFilter === 'all' ? 'desc' : 'asc';\n"),
     ("      ...(stateFilter === 'published'\n        ? {}\n", "      ...(stateFilter === 'published' || stateFilter === 'all'\n        ? {}\n"))

# ---------------------------------------------------------------- one address at a time
# Sign-up can stay closed while a named address (Meta's reviewer, a customer) may still open an account.
edit(Path("apps/backend/src/services/auth/auth.service.ts"),
     ("async canRegister(provider: string) {\n    if (\n",
      "async canRegister(provider: string, email?: string) {\n    const allowed = (process.env.SIGNUP_ALLOWED_EMAILS || '')\n"
      "      .split(',')\n      .map((p) => p.trim().toLowerCase())\n      .filter(Boolean);\n"
      "    if (email && allowed.includes(email.toLowerCase())) {\n      return true;\n    }\n\n    if (\n"),
     ("        if (!(await this.canRegister(provider))) {\n          throw new Error('Registration is disabled');\n        }\n\n        const create = await this._organizationService.createOrgAndUser(\n          body,",
      "        if (!(await this.canRegister(provider, body.email))) {\n          throw new Error('Registration is disabled');\n        }\n\n        const create = await this._organizationService.createOrgAndUser(\n          body,"))

# ---------------------------------------------------------------- invitations
# While sign-up is closed, an unused and unexpired team invitation lets the one address it names open an account.
# So every invitation names an address, also when its link is copied, and without an email service the link is
# copied instead of a message that is never sent.
AUTH = Path("apps/backend/src/services/auth/auth.service.ts")
INVITE = "boolean | { orgId: string; role: 'USER' | 'ADMIN'; id: string; email?: string }"
edit(AUTH,
     ("async canRegister(provider: string, email?: string) {\n",
      f"async canRegister(\n    provider: string,\n    email?: string,\n    invite?: {INVITE}\n  ) {{\n"),
     ("    return (await this._organizationService.getCount()) === 0;\n  }\n",
      """    if (
      email &&
      (await this.invitedEmail(invite)) === email.toLowerCase()
    ) {
      return true;
    }

    return (await this._organizationService.getCount()) === 0;
  }

  // The address an invitation was made for, while it can still be used
  async invitedEmail(invite?: %s) {
    if (
      !invite ||
      typeof invite === 'boolean' ||
      typeof invite.email !== 'string' ||
      !invite.email ||
      (await this._organizationService.isInviteUsed(invite.id))
    ) {
      return undefined;
    }

    return invite.email.toLowerCase();
  }
""" % INVITE),
     ("    addToOrg?: boolean | { orgId: string; role: 'USER' | 'ADMIN'; id: string },\n    pixel?",
      f"    addToOrg?: {INVITE},\n    pixel?"),
     ("        if (!(await this.canRegister(provider, body.email))) {\n          throw new Error('Registration is disabled');\n",
      "        if (!(await this.canRegister(provider, body.email, addToOrg))) {\n          throw new Error(\n"
      "            (await this.invitedEmail(addToOrg))\n              ? 'This invitation is for another email address'\n"
      "              : 'Registration is disabled'\n          );\n"))
edit(Path("apps/backend/src/api/routes/auth.controller.ts"),
     ("  async canRegister() {\n    return {\n      register: await this._authService.canRegister(Provider.LOCAL as string),\n    };\n",
      """  async canRegister(@Req() req: Request) {
    const email = await this._authService.invitedEmail(
      this._authService.getOrgFromCookie(req?.cookies?.org)
    );
    return {
      register:
        !!email ||
        (await this._authService.canRegister(Provider.LOCAL as string)),
      email,
    };
"""),
     # an invited person who first confirms the address by email still arrives in the workspace that invited them
     ("      if (activationRequired) {\n",
      """      if (
        activationRequired &&
        typeof addedOrg !== 'boolean' &&
        addedOrg?.organizationId
      ) {
        response.cookie('showorg', addedOrg.organizationId, {
          domain: getCookieUrlFromDomain(process.env.FRONTEND_URL!),
          ...(!process.env.NOT_SECURED
            ? { secure: true, httpOnly: true, sameSite: 'none' }
            : {}),
          expires: new Date(Date.now() + 1000 * 60 * 60 * 24 * 365),
        });
      }

      if (activationRequired) {
"""))
ORGS = NEST / "database/prisma/organizations"
edit(ORGS / "organization.repository.ts",
     ("  async addUserToOrg(\n",
      """  async isInviteUsed(id: string) {
    return !!(await this._user.model.user.findFirst({
      where: { inviteId: id },
      select: { id: true },
    }));
  }

  async addUserToOrg(
"""))
edit(ORGS / "organization.service.ts",
     ("  addUserToOrg(\n", "  isInviteUsed(id: string) {\n    return this._organizationRepository.isInviteUsed(id);\n  }\n\n  addUserToOrg(\n"),
     ("    if (body.sendEmail) {\n      const inviter",
      "    if (body.sendEmail && !this._notificationsService.hasEmailProvider()) {\n      return { url, emailFailed: true };\n    }\n"
      "    if (body.sendEmail) {\n      const inviter"))
edit(NEST / "dtos/settings/add.team.member.dto.ts",
     ("  @ValidateIf((o) => o.sendEmail)\n", ""), ("  IsString,\n  ValidateIf,\n", "  IsString,\n"))
cut(UI / "settings/teams.component.tsx",
    r"          \{sendEmail && \(\n            <Input\n              label=\"Email\"\n(.*?)            />\n          \)\}\n",
    "          <Input\n            label=\"Email\"\n            placeholder={t('enter_email', 'Enter email')}\n            name=\"email\"\n          />\n")
edit(WEB / "src/app/(app)/auth/page.tsx",
     ("import Link from 'next/link';\n", "import Link from 'next/link';\nimport { cookies } from 'next/headers';\n"),
     ("    const canRegister = (\n      await (await internalFetch('/auth/can-register')).json()\n    ).register;\n",
      """    const invite = (await cookies()).get('org')?.value;
    const { register: canRegister, email } = await (
      await internalFetch('/auth/can-register', {
        ...(invite
          ? { headers: { cookie: `org=${encodeURIComponent(invite)}` } }
          : {}),
      })
    ).json();
"""),
     ("      );\n    }\n  }\n  return <Register />;", "      );\n    }\n    return <Register email={email} />;\n  }\n  return <Register />;"))
edit(UI / "auth/register.tsx",
     ("export function Register() {\n", "export function Register({ email }: { email?: string }) {\n"),
     ("    return <RegisterAfter token=\"\" provider=\"LOCAL\" />;\n", "    return <RegisterAfter token=\"\" provider=\"LOCAL\" email={email} />;\n"),
     ("export function RegisterAfter({\n  token,\n  provider,\n}: {\n  token: string;\n  provider: string;\n",
      "export function RegisterAfter({\n  token,\n  provider,\n  email,\n}: {\n  token: string;\n  provider: string;\n  email?: string;\n"),
     ("      provider: provider,\n    },\n", "      provider: provider,\n      ...(email ? { email } : {}),\n    },\n"))

# ---------------------------------------------------------------- comments on Facebook posts
# Meta ties the first comment (pages_manage_engagement) to pages_read_user_content. We ask for it and use it
# for one thing: how many comments a published post has. No comment text or author is read or kept.
FACEBOOK = NEST / "integrations/social/facebook.provider.ts"
edit(FACEBOOK,
     ("    'pages_read_engagement',\n    'read_insights',\n  ];", "    'pages_read_engagement',\n    'pages_read_user_content',\n    'read_insights',\n  ];"),
     ("      return this.videoPostAnalytics(accessToken, postId, today);\n    }\n\n    try {\n",
      "      return this.videoPostAnalytics(accessToken, postId, today);\n    }\n\n"
      "    const comments = await this.commentCount(accessToken, postId, today);\n\n    try {\n"),
     ("post_clicks,post_clicks_by_type&access_token=${accessToken}`\n        )\n      ).json();\n\n      if (!data || data.length === 0) {\n        return [];\n      }\n\n      const result: AnalyticsData[] = [];\n",
      "post_clicks,post_clicks_by_type&access_token=${accessToken}`\n        )\n      ).json();\n\n      if (!data || data.length === 0) {\n        return comments;\n      }\n\n      const result: AnalyticsData[] = [...comments];\n"),
     ("      console.error('Error fetching Facebook post analytics:', err);\n      return [];\n    }\n  }\n",
      """      console.error('Error fetching Facebook post analytics:', err);
      return comments;
    }
  }

  // Comments people left on a published post, replies included: only the number
  private async commentCount(
    accessToken: string,
    postId: string,
    today: string
  ): Promise<AnalyticsData[]> {
    try {
      const { summary, error } = await (
        await fetch(
          `https://graph.facebook.com/${META_GRAPH_API_VERSION}/${postId}/comments?summary=true&filter=stream&limit=0&access_token=${accessToken}`
        )
      ).json();

      if (error || summary?.total_count === undefined) {
        console.warn('Facebook comment count is not available:', {
          postId,
          error,
        });
        return [];
      }

      return [
        {
          label: 'Comments',
          percentageChange: 0,
          data: [{ total: String(summary.total_count), date: today }],
        },
      ];
    } catch (err) {
      console.error('Error fetching the Facebook comment count:', err);
      return [];
    }
  }
"""))

# ---------------------------------------------------------------- our own features
# Page picker as a searchable list with "Select all"; deleting published posts from Facebook itself.
# Made with: git diff <before> <after> -- apps libraries
if subprocess.run(["git", "apply", str(HERE / "features.patch")]).returncode:
    raise SystemExit("features.patch no longer fits, check upstream")

# ---------------------------------------------------------------- nothing left behind
# (M24.9659 30.4263 is where the drawing of the old wordmark starts)
left = []
for path in (p for root in ROOTS for p in root.rglob("*") if p.suffix in (".ts", ".tsx", ".scss", ".json")):
    for i, line in enumerate(path.read_text().split("\n"), 1):
        if re.match(r"\s*(//|\*|/\*|import |\{?/\*)", line):
            continue
        if re.search(r"\bPostiz\b|postiz\.(com|pro)|gitroom\.com|gitroomhq|M24\.9659 30\.4263", line.replace(SOURCE, "")):
            left.append(f"{path}:{i}: {line.strip()[:140]}")
if left:
    raise SystemExit("Postiz is still visible in:\n" + "\n".join(left))
print(f"{texts} texts, {translated} translations, {colours} colours; tracking and Postiz services removed")
