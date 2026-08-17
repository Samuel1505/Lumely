#![cfg(test)]

use super::*;
use soroban_sdk::testutils::Address as _;
use soroban_sdk::Env;

fn setup<'a>(env: &'a Env) -> (RewardsClient<'a>, Address, Address) {
    let admin = Address::generate(env);
    let payment_tracker = Address::generate(env);

    let contract_id = env.register(Rewards, ());
    let client = RewardsClient::new(env, &contract_id);
    client.initialize(&admin, &payment_tracker);

    (client, admin, payment_tracker)
}

#[test]
fn get_points_for_an_unknown_address_is_zero() {
    let env = Env::default();
    let (client, _admin, _payment_tracker) = setup(&env);

    let anyone = Address::generate(&env);
    assert_eq!(client.get_points(&anyone), 0);
    assert_eq!(client.total_points_awarded(), 0);
}

#[test]
fn award_points_from_the_authorized_caller_accumulates() {
    let env = Env::default();
    env.mock_all_auths();
    let (client, _admin, _payment_tracker) = setup(&env);

    let user = Address::generate(&env);

    // 350_0000000 stroops = 350 whole XLM => 350 points.
    let balance = client.award_points(&user, &350_0000000);
    assert_eq!(balance, 350);
    assert_eq!(client.get_points(&user), 350);

    // 5_0000000 stroops = 5 whole XLM => 5 more points.
    let balance = client.award_points(&user, &5_0000000);
    assert_eq!(balance, 355);
    assert_eq!(client.total_points_awarded(), 355);
}

#[test]
fn award_points_without_the_caller_authorization_is_rejected() {
    let env = Env::default();
    // No mock_all_auths(): award_points requires the stored payment-tracker
    // address to authorize the call, and nothing here provides that.
    let (client, _admin, _payment_tracker) = setup(&env);

    let user = Address::generate(&env);
    let result = client.try_award_points(&user, &10_0000000);
    assert!(result.is_err());
}

#[test]
fn initialize_twice_fails() {
    let env = Env::default();
    let (client, admin, payment_tracker) = setup(&env);

    let result = client.try_initialize(&admin, &payment_tracker);
    assert_eq!(result, Err(Ok(Error::AlreadyInitialized)));
}
