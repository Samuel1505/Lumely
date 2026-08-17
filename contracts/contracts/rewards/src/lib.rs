#![no_std]

use soroban_sdk::{
    contract, contracterror, contractevent, contractimpl, contracttype, symbol_short, Address, Env,
    Symbol,
};

const ADMIN: Symbol = symbol_short!("ADMIN");
const CALLER: Symbol = symbol_short!("CALLER");
const TOTAL: Symbol = symbol_short!("TOTAL");

/// Stroops per point: 1 point is awarded per whole XLM (7-decimal stroops) paid.
const STROOPS_PER_POINT: i128 = 10_000_000;

#[contracttype]
enum DataKey {
    Points(Address),
}

#[contractevent]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct PointsAwardedEvent {
    #[topic]
    pub user: Address,
    pub points: i128,
    pub total: i128,
}

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
pub enum Error {
    AlreadyInitialized = 1,
    NotInitialized = 2,
    Unauthorized = 3,
}

#[contract]
pub struct Rewards;

#[contractimpl]
impl Rewards {
    /// One-time setup: records the contract's admin and the single contract
    /// address (the payment-tracker) allowed to call `award_points`.
    pub fn initialize(env: Env, admin: Address, payment_tracker: Address) -> Result<(), Error> {
        if env.storage().instance().has(&ADMIN) {
            return Err(Error::AlreadyInitialized);
        }
        env.storage().instance().set(&ADMIN, &admin);
        env.storage().instance().set(&CALLER, &payment_tracker);
        env.storage().instance().set(&TOTAL, &0i128);
        Ok(())
    }

    /// Awards loyalty points to `user` for a payment of `amount` stroops.
    /// Only callable by the configured payment-tracker contract: since this
    /// method is invoked as a direct cross-contract call, `require_auth` on
    /// the stored caller address is satisfied automatically for that
    /// contract's own address (no signature needed) and fails for anyone
    /// else, so this can't be spoofed by an unrelated account or contract.
    pub fn award_points(env: Env, user: Address, amount: i128) -> Result<i128, Error> {
        let authorized_caller: Address = env
            .storage()
            .instance()
            .get(&CALLER)
            .ok_or(Error::NotInitialized)?;
        authorized_caller.require_auth();

        let points = amount / STROOPS_PER_POINT;

        let key = DataKey::Points(user.clone());
        let balance: i128 = env.storage().persistent().get(&key).unwrap_or(0);
        let new_balance = balance + points;
        env.storage().persistent().set(&key, &new_balance);

        let total: i128 = env.storage().instance().get(&TOTAL).unwrap_or(0);
        env.storage().instance().set(&TOTAL, &(total + points));

        PointsAwardedEvent {
            user,
            points,
            total: new_balance,
        }
        .publish(&env);

        Ok(new_balance)
    }

    pub fn get_points(env: Env, user: Address) -> i128 {
        env.storage()
            .persistent()
            .get(&DataKey::Points(user))
            .unwrap_or(0)
    }

    pub fn total_points_awarded(env: Env) -> i128 {
        env.storage().instance().get(&TOTAL).unwrap_or(0)
    }
}

mod test;
