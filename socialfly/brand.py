"""Turns a clean Postiz checkout into SocialFLy. Run from the repo root: python3 socialfly/brand.py
Stops with an error when upstream changed something it relies on, so an update never ships half branded."""
import json
import re
import shutil
from pathlib import Path

NAME = "SocialFLy"
SITE = "https://socialfly.site"
SOURCE = "https://github.com/insym-io/postiz-app/tree/socialfly"
WEB = Path("apps/frontend")
HERE = Path("socialfly")


def edit(path, pairs):
    path = WEB / "src" / path
    text = path.read_text()
    for old, new in pairs:
        if old not in text:
            raise SystemExit(f"{path}: not found, check upstream: {old[:80]!r}")
        text = text.replace(old, new)
    path.write_text(text)


# Page titles
titles = 0
for page in (WEB / "src/app").rglob("*.tsx"):
    text = page.read_text()
    new = re.sub(r"(isGeneralServerSide\(\)\s*\?\s*')Postiz", rf"\g<1>{NAME}", text)
    new = new.replace("title: 'Postiz - Agent'", f"title: '{NAME} - Agent'")
    if new != text:
        page.write_text(new)
        titles += 1
if titles < 10:
    raise SystemExit(f"only {titles} page titles found, check upstream")

# Our legal pages
edit("components/auth/register.tsx", [
    ("https://postiz.com/terms", f"{SITE}/terms"),
    ("https://postiz.com/privacy", f"{SITE}/privacy"),
])
edit("components/layout/logout.component.tsx", [("' Postiz'", f"' {NAME}'")])
edit("components/layout/pre-condition.component.tsx", [("another Postiz account", f"another {NAME} account")])

edit("components/launches/connect.link.tsx", [('alt="Postiz"', f'alt="{NAME}"')])

# Login page: Postiz's user count and testimonials are not ours to claim.
# The AGPL asks us to offer our modified source to the people who use it.
layout = WEB / "src/app/(app)/auth/layout.tsx"
text = layout.read_text()
text, n = re.subn(
    r'<div className="text-center">\s*Over .*?</div>\s*<TestimonialComponent />',
    f'''<div className="text-center">
            Plan and publish your social posts
            <br />
            from one calendar
          </div>
          <div className="mt-auto pb-[24px] text-[13px] text-[#A3A3A3]">
            {NAME} runs on Postiz, open source under AGPL-3.0.{{' '}}
            <a className="underline" href="{SOURCE}">
              Source code
            </a>
          </div>''',
    text, flags=re.S)
if n != 1:
    raise SystemExit("login layout changed, check upstream")
text = re.sub(r"import \{ TestimonialComponent \}.*?;\n", "", text)
layout.write_text(text)

# Logos
(WEB / "src/components/new-layout/logo.tsx").write_text("""'use client';

export const Logo = () => {
  return (
    <img
      src="/postiz.svg"
      width="44"
      height="44"
      alt="SocialFLy"
      className="mt-[8px] min-w-[44px] rounded-[10px]"
    />
  );
};
""")
(WEB / "src/components/ui/logo-text.component.tsx").write_text("""import React from 'react';

export const LogoTextComponent = () => {
  return (
    <div className="flex items-center gap-[10px] text-[24px] font-[700]">
      <img
        src="/postiz.svg"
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
shutil.copy(HERE / "icon.svg", WEB / "public/postiz.svg")
shutil.copy(HERE / "icon-256.png", WEB / "public/postiz-fav.png")
shutil.copy(HERE / "icon-256.png", WEB / "public/favicon.png")
shutil.copy(HERE / "favicon.ico", WEB / "public/favicon.ico")

# Texts customers see. Texts about Postiz's own API, CLI and connectors stay as they are.
KEYS = re.compile(
    r"^(connect_link_|connect_confirm_|back_to_postiz|not_selectable_page|you_did_not_grant|delete_.*published_post_note"
    r"|empty_step_|scope_channels_|webhooks_are_a_way|agent_welcome_message|watch_tutorial_|review_ask_)")
changed = 0
for file in Path("libraries/react-shared-libraries/src/translation/locales").glob("*/translation.json"):
    # line by line, so the rest of the file stays byte for byte as upstream has it
    lines = file.read_text().split("\n")
    for i, line in enumerate(lines):
        key = re.match(r'\s*"([^"]+)":', line)
        if key and KEYS.match(key[1]) and "Postiz" in line:
            lines[i] = line.replace("Postiz", NAME)
            changed += 1
    file.write_text("\n".join(lines))
    json.loads(file.read_text())
if changed < 100:
    raise SystemExit(f"only {changed} translated texts found, check upstream")
print(f"{titles} page titles, {changed} translated texts, logos, legal links and login page set to {NAME}")
