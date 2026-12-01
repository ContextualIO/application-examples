FROM rust:1.91-bookworm AS build
WORKDIR /app
COPY Cargo.toml Cargo.lock ./
COPY src/ ./src/
RUN cargo build --release --locked

FROM debian:bookworm-slim
COPY --from=build /app/target/release/rust-hello /usr/local/bin/rust-hello
USER 65532:65532
EXPOSE 8080
CMD ["/usr/local/bin/rust-hello"]
