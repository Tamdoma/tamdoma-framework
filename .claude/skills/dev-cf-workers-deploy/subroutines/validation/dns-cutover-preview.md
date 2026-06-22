# DNS Cutover Preview

Present the occupied-zone cutover plan before mutation. Unconfirmed and dry-run `go_live` emit the deletion/preservation plan without writing a durable snapshot or mutating DNS; confirmed `go_live` is required before DNS deletion, custom-domain attach, and canonical redirect mutation.
