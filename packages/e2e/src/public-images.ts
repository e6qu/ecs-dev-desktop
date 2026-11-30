// SPDX-License-Identifier: AGPL-3.0-or-later
//
// Public images the e2e tests run as ECS tasks. Each one is the Amazon ECR Public
// copy of a Docker official image, because Docker Hub limits anonymous pulls per
// address and the shared CI runners exhaust that limit. Each is pinned by tag and
// by the index digest Docker Hub serves for the tag; scripts/check-image-pins.mjs
// reports when Docker Hub moves the tag.

/** A long-running default command (nginx), so a launched task stays RUNNING. */
export const NGINX_ALPINE =
  "public.ecr.aws/docker/library/nginx:alpine@sha256:7fc0fb4af7bf006aeb31aea88069976060f8f0a0a86b667126742cc17f4e31ae";

/** A small image with `sh` and `httpd`, for tasks that run their own command. */
export const BUSYBOX =
  "public.ecr.aws/docker/library/busybox:latest@sha256:a46257e06c82ad85242d0d38077d0a52d9896389ca60a1a59d3463db586e5fa4";

/** A small image with a shell and a package-free userland. */
export const ALPINE =
  "public.ecr.aws/docker/library/alpine:latest@sha256:f59abe656b692d901e184be3445e084786602108599d2a51d229c0f5a48c71bf";
