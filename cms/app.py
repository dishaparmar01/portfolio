import os
import re

import httpx
import streamlit as st
from postgrest.exceptions import APIError
from supabase import create_client
from supabase_auth.errors import AuthError

st.set_page_config(page_title="Portfolio content manager", page_icon="✦", layout="wide")

TABLE = "portfolio_content"
ADMIN_ROLE = "portfolio_admin"
DATABASE_ERRORS = (APIError, AuthError, httpx.HTTPError, ValueError)

SECTIONS = {
    "Experience": (
        "experience",
        [
            ("period", "Period or status", "text"),
            ("organization", "Organization", "text"),
            ("description", "Verified description", "textarea"),
        ],
    ),
    "Projects": (
        "projects",
        [
            ("type", "Project type", "text"),
            ("summary", "Summary", "textarea"),
            ("problem", "Problem", "textarea"),
            ("approach", "Approach", "textarea"),
            ("contribution", "My contribution", "textarea"),
            ("learning", "Learning", "textarea"),
            ("status", "Status and limitations", "textarea"),
            ("tags", "Technology tags (one per line)", "list"),
            ("href", "Repository URL (https)", "url"),
            ("visual", "Project visual key", "text"),
            ("image", "Optional image path", "text"),
            ("imageAlt", "Optional image description", "text"),
            ("imageCaption", "Optional image caption", "text"),
        ],
    ),
    "Skills": (
        "skills",
        [
            ("symbol", "Table symbol", "text"),
            ("category", "Category", "category"),
            ("number", "Display number", "number"),
        ],
    ),
    "Education": (
        "education",
        [
            ("period", "Study period", "text"),
            ("specialization", "Specialization", "text"),
            ("institution", "Institution", "text"),
            ("location", "Location", "text"),
            ("progress", "Progress", "text"),
            ("cgpa", "GPA / result", "text"),
            ("scale", "Result scale", "text"),
        ],
    ),
    "Certifications": (
        "certifications",
        [
            ("organization", "Issuing organization", "text"),
            ("pdf", "PDF filename under portfolio/public/certificates", "text"),
            ("image", "Preview filename under portfolio/public/certificates", "text"),
        ],
    ),
    "Site copy": (
        "site",
        [
            ("name", "Name", "text"),
            ("hero_eyebrow", "Hero eyebrow", "text"),
            ("professional_identity", "Professional identity", "text"),
            ("hero_headline_top", "Hero headline (first line)", "text"),
            ("hero_headline_bottom", "Hero headline (second line)", "text"),
            ("hero_lede", "Hero introduction", "textarea"),
            ("introduction_location", "Introduction location", "text"),
            ("introduction_headline_line_1", "Introduction headline (line 1)", "text"),
            ("introduction_headline_line_2", "Introduction headline (line 2)", "text"),
            ("introduction_headline_line_3", "Introduction headline (line 3)", "text"),
            ("introduction_paragraphs", "Introduction paragraphs (one per line)", "list"),
            ("interests", "Areas of interest (one per line)", "list"),
            ("experience_intro", "Experience section introduction", "textarea"),
            ("experience_note", "Experience note", "textarea"),
            ("projects_intro", "Projects section introduction", "textarea"),
            ("skills_intro", "Skills section introduction", "textarea"),
            ("education_intro", "Education section introduction", "textarea"),
            ("certifications_intro", "Certifications section introduction", "textarea"),
            ("contact_headline_line_1", "Contact headline (line 1)", "text"),
            ("contact_headline_line_2", "Contact headline (line 2)", "text"),
            ("contact_description", "Contact introduction", "textarea"),
            ("email", "Contact email", "text"),
            ("linkedin_url", "LinkedIn URL (https)", "url"),
            ("linkedin_label", "LinkedIn display label", "text"),
            ("github_url", "GitHub URL (https)", "url"),
            ("github_label", "GitHub display label", "text"),
        ],
    ),
}


def get_setting(section, key, environment_name):
    try:
        value = st.secrets.get(section, {}).get(key)
    except (KeyError, FileNotFoundError):
        value = None
    return value or os.environ.get(environment_name, "")


def slugify(value):
    slug = re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")
    return slug


def set_success(message):
    st.session_state["cms_success"] = message
    st.rerun()


def render_section(client, label, section, field_specs, all_records):
    st.subheader(label)
    records = [record for record in all_records if record["section"] == section]

    st.dataframe(
        [
            {
                "Title": record["title"],
                "Slug": record["slug"],
                "Published": record["is_published"],
                "Order": record["sort_order"],
            }
            for record in records
        ],
        use_container_width=True,
        hide_index=True,
    )

    record_options = {}
    if section != "site" or not records:
        record_options["Add new record"] = None
    for record in records:
        record_options[f'{record["title"]} · {record["slug"]}'] = record
    selected_label = st.selectbox(
        "Select a record to edit",
        list(record_options),
        key=f"record-select-{section}",
    )
    selected = record_options[selected_label]
    current_content = selected["content"] if selected else {}

    with st.form(f"record-form-{section}"):
        record_key = selected["id"] if selected else "new"
        title = st.text_input(
            "Title",
            value=selected["title"] if selected else "",
            key=f"{section}-{record_key}-title",
            help="For experience, enter the role. For skills, enter the skill name.",
        )
        slug = st.text_input(
            "Stable slug",
            key=f"{section}-{record_key}-slug",
            value=selected["slug"] if selected else ("site-copy" if section == "site" else ""),
            disabled=section == "site",
            help="Leave blank for a slug generated from the title.",
        )
        content = {}
        for field, field_label, kind in field_specs:
            value = current_content.get(field, "")
            widget_key = f"{section}-{record_key}-{field}"
            if kind == "textarea":
                content[field] = st.text_area(field_label, value=str(value), key=widget_key)
            elif kind == "list":
                lines = "\n".join(str(item) for item in value) if isinstance(value, list) else str(value)
                entered = st.text_area(field_label, value=lines, key=widget_key)
                content[field] = [line.strip() for line in entered.splitlines() if line.strip()]
            elif kind == "category":
                categories = ["Language", "Data", "Models", "Tools", "Core"]
                category_index = categories.index(value) if value in categories else 0
                content[field] = st.selectbox(
                    field_label,
                    categories,
                    index=category_index,
                    key=widget_key,
                )
            elif kind == "number":
                content[field] = st.number_input(
                    field_label,
                    value=int(value) if value != "" else 0,
                    step=1,
                    key=widget_key,
                )
            else:
                content[field] = st.text_input(field_label, value=str(value), key=widget_key)

        sort_order = st.number_input(
            "Display order",
            value=int(selected["sort_order"]) if selected else 10,
            step=10,
            key=f"{section}-{record_key}-sort-order",
        )
        is_published = st.checkbox(
            "Published on the public portfolio",
            value=selected["is_published"] if selected else True,
            key=f"{section}-{record_key}-published",
        )
        delete_confirmed = st.checkbox(
            "I confirm permanent deletion of the selected record",
            value=False,
            key=f"{section}-{record_key}-delete-confirm",
            disabled=selected is None,
        )
        save_clicked = st.form_submit_button("Save record")
        delete_clicked = st.form_submit_button("Delete selected record", disabled=selected is None)

    if not save_clicked and not delete_clicked:
        return

    if delete_clicked:
        if not selected or not delete_confirmed:
            st.error("Select a record and confirm deletion before deleting it.")
            return
        try:
            client.table(TABLE).delete().eq("id", selected["id"]).execute()
        except DATABASE_ERRORS as error:
            st.error(f"Could not delete the record: {error}")
            return
        set_success(f"{label} record deleted.")

    if save_clicked:
        final_slug = slug.strip() or slugify(title)
        if not title.strip() or not final_slug:
            st.error("A title and a valid slug are required.")
            return
        if any(
            kind == "url" and content.get(field) and not content[field].startswith("https://")
            for field, _, kind in field_specs
        ):
            st.error("Website and repository links must start with https://.")
            return

        record_data = {
            "section": section,
            "slug": final_slug,
            "title": title.strip(),
            "content": content,
            "sort_order": int(sort_order),
            "is_published": is_published,
        }
        try:
            if selected:
                client.table(TABLE).update(record_data).eq("id", selected["id"]).execute()
                message = f"{label} record saved."
            else:
                client.table(TABLE).insert(record_data).execute()
                message = f"{label} record added."
        except DATABASE_ERRORS as error:
            st.error(f"Could not save the record: {error}")
            return
        set_success(message)


def main():
    st.title("Portfolio content manager")
    st.caption("Private admin dashboard · Changes publish through Supabase; the website keeps its saved content as a fallback.")

    supabase_url = get_setting("supabase", "url", "SUPABASE_URL")
    anon_key = get_setting("supabase", "anon_key", "SUPABASE_ANON_KEY")
    if not supabase_url or not anon_key:
        st.error("Configure supabase.url and supabase.anon_key in Streamlit secrets, or set SUPABASE_URL and SUPABASE_ANON_KEY.")
        st.stop()

    if "cms_client" not in st.session_state:
        with st.form("admin-login"):
            email = st.text_input("Administrator email", autocomplete="email")
            password = st.text_input("Password", type="password", autocomplete="current-password")
            login_clicked = st.form_submit_button("Sign in")

        if login_clicked:
            try:
                client = create_client(supabase_url, anon_key)
                response = client.auth.sign_in_with_password({"email": email, "password": password})
                user = response.user
                app_metadata = getattr(user, "app_metadata", None) or {}
                if app_metadata.get("role") != ADMIN_ROLE:
                    client.auth.sign_out()
                    st.error("This account is authenticated but is not authorized as a portfolio administrator.")
                    return
            except DATABASE_ERRORS as error:
                st.error(f"Sign-in failed: {error}")
                return

            st.session_state["cms_client"] = client
            st.session_state["cms_email"] = user.email
            st.rerun()
        return

    client = st.session_state["cms_client"]
    st.sidebar.success(f"Signed in as {st.session_state.get('cms_email', 'administrator')}")
    if st.sidebar.button("Sign out"):
        try:
            client.auth.sign_out()
        except DATABASE_ERRORS as error:
            st.sidebar.error(f"Sign-out failed: {error}")
        else:
            st.session_state.pop("cms_client", None)
            st.session_state.pop("cms_email", None)
            st.rerun()

    success = st.session_state.pop("cms_success", None)
    if success:
        st.success(success)

    try:
        all_records = (
            client.table(TABLE)
            .select("id, section, slug, title, content, sort_order, is_published")
            .order("section")
            .order("sort_order")
            .order("title")
            .execute()
            .data
        )
    except DATABASE_ERRORS as error:
        st.error(f"Could not load portfolio records: {error}")
        return

    tabs = st.tabs(list(SECTIONS))
    for tab, (label, (section, field_specs)) in zip(tabs, SECTIONS.items()):
        with tab:
            render_section(client, label, section, field_specs, all_records)


if __name__ == "__main__":
    main()
