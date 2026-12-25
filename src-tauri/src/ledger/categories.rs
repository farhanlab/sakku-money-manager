use super::*;

/* -------------------------------------------------------------------------- */
/* Kategori                                                                    */
/* -------------------------------------------------------------------------- */

fn normalize_category_name(
    data: &SakkuData,
    raw: &str,
    kind: CategoryKind,
    exclude_id: Option<&str>,
) -> SakkuResult<String> {
    let name = raw.trim().to_string();
    if name.is_empty() {
        return Err(SakkuError::api(
            "CATEGORY_NAME_REQUIRED",
            "Nama kategori wajib diisi.",
        ));
    }
    if name.chars().count() > MAX_NAME_LENGTH {
        return Err(SakkuError::api(
            "CATEGORY_NAME_TOO_LONG",
            "Nama kategori maksimal 30 karakter.",
        ));
    }
    let duplicate = data.categories.iter().any(|c| {
        c.archived_at.is_none()
            && exclude_id != Some(c.id.as_str())
            && c.kind == kind
            && c.name.trim().to_lowercase() == name.to_lowercase()
    });
    if duplicate {
        return Err(SakkuError::api(
            "CATEGORY_NAME_TAKEN",
            "Nama kategori sudah dipakai.",
        ));
    }
    Ok(name)
}

fn normalize_category_color(raw: &str) -> SakkuResult<String> {
    let color = raw.trim().to_string();
    if !is_valid_color(&color) {
        return Err(SakkuError::api("INVALID_COLOR", "Warna kategori tidak dikenal."));
    }
    Ok(color)
}

pub fn create_category(data: &mut SakkuData, input: &CategoryInput) -> SakkuResult<Category> {
    let name = normalize_category_name(data, &input.name, input.kind, None)?;
    let color = normalize_category_color(&input.color)?;
    let category = Category {
        id: new_uuid(),
        name,
        kind: input.kind,
        icon: if input.icon.trim().is_empty() {
            "more".to_string()
        } else {
            input.icon.trim().to_string()
        },
        color,
        archived_at: None,
    };
    data.categories.push(category.clone());
    Ok(category)
}

pub fn update_category(
    data: &mut SakkuData,
    id: &str,
    input: &CategoryUpdateInput,
) -> SakkuResult<Category> {
    let Some(index) = data
        .categories
        .iter()
        .position(|c| c.id == id && c.archived_at.is_none())
    else {
        return Err(SakkuError::api("CATEGORY_NOT_FOUND", "Kategori tidak ditemukan."));
    };
    let kind = data.categories[index].kind;
    let name = normalize_category_name(data, &input.name, kind, Some(id))?;
    let color = normalize_category_color(&input.color)?;
    let icon = if input.icon.trim().is_empty() {
        "more".to_string()
    } else {
        input.icon.trim().to_string()
    };
    let category = &mut data.categories[index];
    category.name = name;
    category.icon = icon;
    category.color = color;
    Ok(category.clone())
}

pub fn category_deletion_info(data: &SakkuData, id: &str) -> SakkuResult<CategoryDeletionInfo> {
    let Some(category) = data
        .categories
        .iter()
        .find(|c| c.id == id && c.archived_at.is_none())
    else {
        return Err(SakkuError::api("CATEGORY_NOT_FOUND", "Kategori tidak ditemukan."));
    };
    let count = data
        .transactions
        .iter()
        .filter(|t| t.category_id.as_deref() == Some(id))
        .count();
    Ok(CategoryDeletionInfo {
        category_id: category.id.clone(),
        category_name: category.name.clone(),
        transaction_count: count,
        will_archive: count > 0,
    })
}

pub fn delete_category(
    data: &mut SakkuData,
    id: &str,
    now: DateTime<Local>,
) -> SakkuResult<DeleteCategoryResult> {
    let Some(index) = data
        .categories
        .iter()
        .position(|c| c.id == id && c.archived_at.is_none())
    else {
        return Err(SakkuError::api("CATEGORY_NOT_FOUND", "Kategori tidak ditemukan."));
    };
    let used = data
        .transactions
        .iter()
        .any(|t| t.category_id.as_deref() == Some(id));
    if used {
        data.categories[index].archived_at = Some(to_utc_iso(now));
        Ok(DeleteCategoryResult { archived: true })
    } else {
        data.categories.remove(index);
        Ok(DeleteCategoryResult { archived: false })
    }
}
