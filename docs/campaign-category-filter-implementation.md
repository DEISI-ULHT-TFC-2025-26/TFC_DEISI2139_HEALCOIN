# Add Campaign Category Filter

Date: 2026-06-10
Status: Draft
Scope: cross-service

## Goal

Provides the ability for users to visualize and filter campaigns by different action areas (categories) to better target their support.

## Context

Currently, campaigns don't have a category assigned to them. Users cannot filter campaigns to find specific causes they want to support. This feature adds a new `category` attribute to the `Campaign` model and implements the necessary UI filters in the Angular frontend.

## Proposed Scope

- **Backend:**
  - Create a new enum `CampaignCategory` with English values: "CLINICAL_MATERIALS", "EQUIPMENT", and "EDUCATIONAL_PREVENTION".
  - Add `category` column to `Campaign` entity.
  - Update `CreateCampaignDto` to include `category`.
  - Update `CampaignsService.findAll` and `CampaignsService.findPaginated` to accept an optional `category` filter.
  - Update `CampaignsController.findAll` and `findPaginated` to receive `category` from query params.
  - Ensure database schema is updated (via synchronization or migration).

- **Frontend:**
  - Update `CampaignDto` interface to include `category`.
  - Update `CampaignListService` to send the `category` filter via HTTP params.
  - Update `CampaignList` component to manage the selected category state, including a mapping object to translate backend enums to Portuguese for the UI.
  - Add filter buttons/tabs in `campaign-list.html` above the campaign grid showing translated text.

## API / Data Model Impact

- `Campaign` entity: Added `category` field (enum).
- `CreateCampaignDto`: Added `category` field.
- `GET /campaigns` and `GET /campaigns/paginated`: Added `category` query parameter.

## Risks

1. Existing campaigns in the database might not have a category assigned. Making the field nullable or adding a default value prevents errors.
2. Ensure the strings used in the Angular frontend exactly match the backend enum values for accurate filtering.

## Acceptance Criteria

1. The `Campaign` entity in PostgreSQL includes an enum attribute for the category.
2. The base categories are supported: "Materiais Clínicos", "Equipamentos", and "Projetos Educativos/Prevenção".
3. The frontend campaign gallery presents filter buttons/tabs.
4. Clicking a filter button updates the list of active campaigns to show only those matching the category.

## Implementation Notes

- Create the enum first.
- Update the entity and DTO.
- Update the service and controller to accept and process the filter.
- Update frontend DTO, service, component, and HTML template.

## Status

- Draft
- In review
