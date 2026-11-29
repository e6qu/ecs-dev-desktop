# SPDX-License-Identifier: AGPL-3.0-or-later
# Golden workspace RUST variant: the shared base + a system-wide rustup/cargo
# (+ build-essential for the C linker rustc needs). Slim alternative to omnibus.
#
#   docker build -t edd-base infra/images/base
#   docker build --build-arg BASE=edd-base -t edd-workspace-rust infra/images/rust
ARG BASE=edd-base:latest
FROM ${BASE}

ENV RUSTUP_HOME="/opt/rust/rustup" \
    CARGO_HOME="/opt/rust/cargo"
ENV PATH="/opt/rust/cargo/bin:${PATH}"

# C toolchain — rustc/cargo need a linker (cc) to produce binaries.
RUN apt-get update && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends build-essential \
    && rm -rf /var/lib/apt/lists/*

# Rust — system-wide rustup/cargo (world-writable caches so `workspace` builds) +
# the clippy (linter) and rustfmt (formatter) components.
# PINNED: rustup installs the named toolchain rather than whatever "stable" is today.
ARG RUST_VERSION=1.100.1
RUN curl -fsSL https://sh.rustup.rs | sh -s -- -y --no-modify-path --profile minimal --default-toolchain "${RUST_VERSION}" \
    && /opt/rust/cargo/bin/rustup component add clippy rustfmt \
    && chmod -R a+rwX /opt/rust \
    && /opt/rust/cargo/bin/cargo --version \
    && /opt/rust/cargo/bin/cargo clippy --version && /opt/rust/cargo/bin/cargo fmt --version

# Rust security/SCA: cargo-audit scans Cargo.lock against the RustSec advisory DB —
# the Rust analog of bandit/trivy's dependency audit (the per-language SCA from #95).
# `cargo install` lands it in $CARGO_HOME/bin (/opt/rust/cargo/bin, already on PATH);
# `--locked` pins its own build deps. Drop the downloaded crate registry afterward to
# keep the image lean (the advisory DB itself is fetched lazily at first `cargo audit`).
# PINNED: `cargo install cargo-audit` alone resolved the newest crate each build.
ARG CARGO_AUDIT_VERSION=0.23.0
RUN /opt/rust/cargo/bin/cargo install cargo-audit --version "${CARGO_AUDIT_VERSION}" --locked \
    && rm -rf /opt/rust/cargo/registry \
    && chmod -R a+rwX /opt/rust \
    && /opt/rust/cargo/bin/cargo audit --version

# Rust VS Code language support into the built-in extensions dir (baked at build).
RUN openvscode-server --install-extension rust-lang.rust-analyzer@0.3.3113 --extensions-dir /opt/openvscode-server/extensions \
    && chmod -R a+rX /opt/openvscode-server/extensions

# /opt/rust/cargo/bin isn't on the base PATH — overwrite the PATH drop-ins so login
# shells and the ssh-exec channel both find `cargo` (+ export RUSTUP_HOME/CARGO_HOME).
RUN printf '%s\n' \
      'export RUSTUP_HOME="/opt/rust/rustup"' \
      'export CARGO_HOME="/opt/rust/cargo"' \
      'export PATH="/data/home/.npm-global/bin:/data/home/.local/bin:/opt/rust/cargo/bin:${PATH}"' \
      > /etc/profile.d/edd-path.sh \
    && chmod 0644 /etc/profile.d/edd-path.sh
RUN printf '%s\n' \
      'SetEnv PATH=/data/home/.npm-global/bin:/data/home/.local/bin:/opt/rust/cargo/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin' \
      > /etc/ssh/sshd_config.d/10-edd-path.conf \
    && chmod 0644 /etc/ssh/sshd_config.d/10-edd-path.conf
