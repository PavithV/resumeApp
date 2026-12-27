package org.example.cvset.exchange

/** The codes are part of the interface in src/exchange/exchange.ts. */
class ExchangeException(
    val code: String,
) : Exception(code)
