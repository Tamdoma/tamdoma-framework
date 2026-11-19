# Issue: probe-html-accept

- [probe-html-accept](probe-html-accept/brief.md): the dilutor liveness check and the sourcing probe send one shared HTML Accept header, so a server that rejects a bare `*/*` request is no longer marked dead
