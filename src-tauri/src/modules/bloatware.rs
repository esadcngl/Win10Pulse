use serde::{Deserialize, Serialize};
use std::collections::HashSet;

use crate::engine::catalog::{is_package_protected, load_bloatware_catalog, BloatwareCatalogItem};
use crate::engine::ps::{ps_quote, run_powershell};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct InstalledBloatwareView {
    #[serde(flatten)]
    pub item: BloatwareCatalogItem,
    pub installed: bool,
}

pub fn list_bloatware_status() -> Result<Vec<InstalledBloatwareView>, String> {
    let catalog = load_bloatware_catalog()?;
    let script = "Get-AppxPackage | Where-Object { -not $_.IsFramework -and -not $_.NonRemovable } | Select-Object -ExpandProperty Name";
    let stdout = run_powershell(script).unwrap_or_default();

    let installed_set: HashSet<String> = stdout
        .lines()
        .map(|l| l.trim().to_lowercase())
        .filter(|l| !l.is_empty())
        .collect();

    let mut out = Vec::with_capacity(catalog.len());
    for item in catalog {
        let installed = installed_set.contains(&item.package_name.to_lowercase());
        out.push(InstalledBloatwareView { item, installed });
    }
    Ok(out)
}

pub fn remove_bloatware_package(
    package_name: &str,
    remove_provisioned: bool,
) -> Result<String, String> {
    if is_package_protected(package_name) {
        return Err(format!(
            "Güvenlik Koruması: '{package_name}' sistemin çalışması için korumalı pakettir ve kaldırılamaz."
        ));
    }

    // Verify package exists in our curated catalog (no arbitrary package uninstall)
    let catalog = load_bloatware_catalog()?;
    let known = catalog
        .iter()
        .any(|c| c.package_name.eq_ignore_ascii_case(package_name));
    if !known {
        return Err(format!(
            "'{package_name}' doğrulanmış kaldırma kataloğunda yer almıyor."
        ));
    }

    let prov_cmd = if remove_provisioned {
        format!(
            "Get-AppxProvisionedPackage -Online | Where-Object {{ $_.DisplayName -eq {0} }} | Remove-AppxProvisionedPackage -Online -ErrorAction SilentlyContinue | Out-Null;",
            ps_quote(package_name)
        )
    } else {
        String::new()
    };

    let script = format!(
        "Get-AppxPackage -Name {0} -AllUsers -ErrorAction SilentlyContinue | Remove-AppxPackage -AllUsers -ErrorAction SilentlyContinue; \
         Get-AppxPackage -Name {0} -ErrorAction SilentlyContinue | Remove-AppxPackage -ErrorAction SilentlyContinue; \
         {1} \
         Write-Output 'OK'",
        ps_quote(package_name),
        prov_cmd
    );

    run_powershell(&script)?;
    Ok(format!("Kaldırıldı: {package_name}"))
}
