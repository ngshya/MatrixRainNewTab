# Security policy

## Supported versions

Only the [latest release](https://github.com/ngshya/MatrixRainNewTab/releases/latest) gets fixes. Chrome updates extensions installed from the Chrome Web Store by itself; a copy loaded by hand has to be replaced.

## Reporting a vulnerability

Please do not open a public issue. Use the [private report form](https://github.com/ngshya/MatrixRainNewTab/security/advisories/new) instead: only the maintainer can read it.

It helps to include:

- the version of the extension and of Chrome
- the steps to reproduce the problem
- what someone could do with it

This is a free project kept up in spare time, so there is no guaranteed response time and no bounty. Reports are read and taken seriously. Once a fix is out, the problem is made public, with credit to whoever reported it if they want it.

## What counts

Examples of what matters here:

- running code or markup through settings, phrases, quick links or typed text
- opening an address that is not `http` or `https`
- sending data anywhere without the user asking for it
- anything that goes beyond the `search` and `storage` permissions

Problems in Chrome itself go to the [Chromium project](https://www.chromium.org/Home/chromium-security/reporting-security-bugs/), and problems in the search engine or in a linked site go to their owners.
