# Issue: drawing-uploads

- [upload-kit](upload-kit/brief.md): the upload Worker and its single settings file in the deploy kit
- [formspark-proof-upload-field](formspark-proof-upload-field/brief.md): the forms-provision proof runner checks the attachment field a case writes
- [upload-form-declaration](upload-form-declaration/brief.md): one optional `file_upload_field` per form, carried from forms-provision to forms.yaml, with the picker, link field, upload script and retention heading emitted
- [upload-deploy-record](upload-deploy-record/brief.md): deploy prep records the bucket for an upload site, copies the kit and halts on kit drift
- [upload-deploy-config](upload-deploy-config/brief.md): upload sites keep their Worker, bucket and rate limits through every deploy phase, with the bucket, lifecycle rule and go-live upload probes
- [upload-scope-guards](upload-scope-guards/brief.md): uploads are refused before any write on EmDash, on offers whose forms declare uploads and on conversion of an upload site
