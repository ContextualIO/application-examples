FROM images.contextual.io/worker/base/worker-adapter-rust@sha256:ec7dfef3906372610022ec1454d9ca4a5fb6308bba0a5670092dab35259645c0 AS adapter
FROM --platform=$BUILDPLATFORM rust:1.99.1-bookworm@sha256:edaa2a8cc254d5936207af267114814c61cceea40b46eaa4e976068af55e20e7 AS toolchain
COPY --from=adapter /opt/contextual/worker-adapter-rust/contextual-worker /contextual-worker
WORKDIR /app

FROM toolchain AS build
ARG BUILDARCH
ARG TARGETARCH
RUN test "$TARGETARCH" = amd64 && \
    if [ "$BUILDARCH" != amd64 ]; then \
      apt-get update && apt-get install -y --no-install-recommends gcc-x86-64-linux-gnu libc6-dev-amd64-cross && \
      rm -rf /var/lib/apt/lists/* && rustup target add x86_64-unknown-linux-gnu; \
    fi
ENV CARGO_TARGET_X86_64_UNKNOWN_LINUX_GNU_LINKER=x86_64-linux-gnu-gcc \
    CC_x86_64_unknown_linux_gnu=x86_64-linux-gnu-gcc
COPY Cargo.toml Cargo.lock ./
COPY src ./src
RUN --mount=type=cache,target=/usr/local/cargo/registry \
    cargo build --locked --release --target x86_64-unknown-linux-gnu

FROM scratch AS payload
COPY --from=build /app/target/x86_64-unknown-linux-gnu/release/managed-rust-inspections /worker-bin
