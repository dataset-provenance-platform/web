/** Short names for the generated types of the backend. */
import type { components } from "./schema";

type Schemas = components["schemas"];

export type Role = Schemas["Role"];
export type Session = Schemas["SessionView"];
export type Account = Schemas["AccountView"];
export type Dataset = Schemas["OwnDatasetView"];
export type DatasetVersion = Schemas["OwnVersionView"];
export type CatalogDataset = Schemas["CatalogDataset"];
export type License = Schemas["LicenseView"];
export type LicenseTemplate = Schemas["LicenseTemplateView"];
export type OwnerRequest = Schemas["OwnerRequestView"];
export type ResearcherRequest = Schemas["ResearcherRequestView"];
export type RequestState = Schemas["RequestState"];
export type JobState = Schemas["JobState"];
export type Job = Schemas["JobView"];
export type JobMetric = Schemas["MetricView"];
export type Template = Schemas["TemplateView"];
export type Chain = Schemas["ChainView"];
export type Verification = Schemas["Verification"];
export type TrainingMode = Schemas["TrainingMode"];
