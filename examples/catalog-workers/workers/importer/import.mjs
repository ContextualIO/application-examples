try {
  const response = await fetch(process.env.CATALOG_URL, { signal: AbortSignal.timeout(10_000) })
  if (!response.ok) throw new Error(`Catalog returned HTTP ${response.status}`)
  const { stage, products } = await response.json()
  if (!Array.isArray(products)) throw new Error('Catalog did not return a product list')
  console.log(`Read ${products.length} products from ${stage}`)
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 1
}
