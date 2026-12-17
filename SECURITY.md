# Security Policy

## Architectural Safety Guarantees
* **No Arbitrary Command Execution:** The UI never passes raw PowerShell or CMD strings to the Rust backend. Every IPC command maps to a typed catalog ID or strictly validated parameter.
* **Protected System Blacklists:** Core Windows services (`nsi`, `appxsvc`, `usosvc`, `wuauserv`, `windefend`, etc.) and core AppX frameworks (`WindowsStore`, `UI.Xaml`, `VCLibs`, `SecHealthUI`) are blocked in Rust code and enforced by automated unit tests.
* **Official Windows Defender APIs Only:** Win10Pulse never bypasses Tamper Protection or deletes Defender binaries. It strictly uses official `Get/Set/Add/Remove-MpPreference` cmdlets for CPU throttling and exclusions.
* **WebView2 Integrity:** Microsoft Edge removal explicitly omits `--msedgewebview` and verifies WebView2 Runtime availability afterward.

## Reporting a Vulnerability
Please open a GitHub Security Advisory (private vulnerability report) rather than a public issue if you find a privilege-escalation or command-injection bug.
