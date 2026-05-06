export type Handoff = {
  $schema: "handoff-v1";
  inputs: {
    dist_path: string;
    site_seed: string;
    network_config_path: string;
    site_id?: string;
  };
  outputs: {
    log_path?: string;
  };
};

export type NetworkConfig = {
  structural_similarity_threshold: number;
  class_hash_length: number;
  asset_dir_prefix_format: string;
  reversibility_map_emit: boolean;
  dom_permutation_enabled: boolean;
  network_filename_ledger_path: string;
  idempotency_exclusion_extra: string[];
};

export type SummaryStatus = "ok" | "already_anonymized";

export type AnonymizerSummary = {
  _schema_version: "1.0.0";
  site_id: string;
  dom_shape_hash: string;
  asset_dir_prefix: string;
  class_hash_prefix: string;
  inner_filename_count: number;
  status: SummaryStatus;
};

export type AnonymizerReport = {
  _schema_version: "1.0.0";
  site_id: string;
  status: SummaryStatus;
  transformation_counts: Record<string, number>;
  class_token_snapshot: string[];
  source_dist_hash: string;
  output_dist_hash: string;
  seed_fingerprint: string;
  config_fingerprint: string;
  _anonymizer_version: string;
  exclusions_applied: string[];
  dom_shape_hash: string;
  asset_dir_prefix: string;
  class_hash_prefix: string;
  inner_filename_count: number;
  warnings: string[];
};

export type AnonymizerFailure = {
  _schema_version: "1.0.0";
  site_id: string;
  failed_pass: string;
  error_code: string;
  error_context: Record<string, string | number | boolean | string[]>;
  failed_dist_path: string;
  status: "failed";
};

export type PassResult = {
  counts: Record<string, number>;
  warnings: string[];
};

export type ClassRewriteResult = PassResult & {
  mapping: Record<string, string>;
  classTokenSnapshot: string[];
  classHashPrefix: string;
};

export type AssetDirectoryResult = PassResult & {
  assetDirPrefix: string;
  mapping: Record<string, string>;
};

export type InnerHashResult = PassResult & {
  mapping: Record<string, string>;
  innerFilenameCount: number;
};
