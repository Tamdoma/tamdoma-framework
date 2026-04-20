export interface ManifestEntry {
  key: string;
  type: string;
  description?: string;
  values?: string[];
  items_type?: string;
  source?: string;
}

export interface ManifestVariant {
  when: Record<string, unknown>;
  required?: ManifestEntry[];
}

export interface OneOfGroup {
  mode: 'any_of' | 'exactly_one';
  keys: string[];
  description?: string;
  when_mode?: string[];
}

export interface InputManifest {
  required?: ManifestEntry[];
  optional?: ManifestEntry[];
  variants?: ManifestVariant[];
  one_of?: OneOfGroup[];
}

export interface ProducesEntry {
  key: string;
  output_path_pattern?: string;
  format?: string;
  description?: string;
}

export interface SkillContract {
  name: string;
  inputs: InputManifest | null;
  produces: ProducesEntry[] | null;
  workspace: string | null;
  libraries: unknown;
}
