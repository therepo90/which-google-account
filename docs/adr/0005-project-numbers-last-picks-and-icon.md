# 0005. Match by project number, remember the last pick, check on a click

Date: 2027-01-01 · Status: Accepted · Amends 0001, 0003

## Context

Names cannot tell several apps of one login provider apart, two accounts can be connected to one site, and some sites never open a sign-in window.

## Decision

- The page of a connected app holds the number of its Google project, the same number that starts the `client_id` of the sign-in request
  (checked on investing.com). It confirms or corrects the match by name. Only apps already matched by name are looked at, at most eight per account.
- The owner agreed to keep the last pick: app name, e-mail and time in `chrome.storage.local`, from clicks in Google's account chooser only.
  The choice in Chrome's own window is not recorded: it could be learned only from the sign-in token, which the extension must not read.
- A click on the icon shows the panel for the current site. The welcome page is the options page, with "Forget my picks".

## Consequences

- New permission `storage` (Chrome shows no warning for it). 0001's "store nothing" now means: nothing from Google's list.
- An app that is connected under an unknown name is still missed.
