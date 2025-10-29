import { AccountInfo, SimInfo } from '../models/nsps.model';
import { ZOHOCRMSDK } from '../config';

/**
 * Maps NSPS account_info to Zoho CRM Contacts structure
 * @param accountInfo NSPS account information
 * @returns Zoho CRM Record object for Contacts module
 */
export function mapAccountInfoToContact(
    accountInfo: AccountInfo
): ZOHOCRMSDK.Record.Record {
    const {
        firstname,
        lastname,
        email,
        phone1,
        bill_status,
        billing_model,
        blocked,
        product_name,
        status,
        i_account,
        id,
    } = accountInfo;

    const record = new ZOHOCRMSDK.Record.Record();

    // Standard Contact fields
    if (firstname) {
        record.addKeyValue('First_Name', firstname);
    }

    if (lastname) {
        record.addKeyValue('Last_Name', lastname);
    }

    if (email) {
        record.addKeyValue('Email', email);
    }

    if (phone1) {
        record.addKeyValue('Mobile', phone1);
    }

    // Custom PortaBilling fields
    if (bill_status) {
        record.addKeyValue(
            'Bill_Status_PB',
            new ZOHOCRMSDK.Choice(bill_status)
        );
    }

    if (billing_model) {
        record.addKeyValue(
            'Billing_Model_PB',
            new ZOHOCRMSDK.Choice(billing_model)
        );
    }

    if (blocked !== undefined) {
        record.addKeyValue('Blocked_PB', blocked);
    }

    if (product_name) {
        record.addKeyValue('Product_Name_PB', product_name);
    }

    if (status) {
        record.addKeyValue('Account_Status_PB', new ZOHOCRMSDK.Choice(status));
    }

    if (i_account !== undefined) {
        record.addKeyValue('I_Account_PB', i_account);
    }

    if (id) {
        record.addKeyValue('I_PB', id);
    }

    return record;
}

/**
 * Maps NSPS sim_info to Zoho CRM SIM_Cards structure
 * @param simInfo NSPS SIM information
 * @param relatedContactId Optional related contact ID
 * @returns Zoho CRM Record object for SIM_Cards module
 */
export function mapSimInfoToSimCard(
    simInfo: SimInfo,
    relatedContactId?: string | null
): ZOHOCRMSDK.Record.Record {
    const { i_sim_card, imsi, msisdn, status } = simInfo;

    const record = new ZOHOCRMSDK.Record.Record();

    // SIM Card fields
    if (i_sim_card !== undefined) {
        record.addKeyValue('I_SIM_Card', i_sim_card);
    }

    if (imsi) {
        record.addKeyValue('IMSI', imsi);
    }

    if (msisdn) {
        record.addKeyValue('MSISDN', msisdn);
    }

    if (status) {
        record.addKeyValue('Status', new ZOHOCRMSDK.Choice(status));
    }

    // Link to related contact if provided
    if (relatedContactId === null) {
        record.addKeyValue('Related_Contact', null);
    } else if (relatedContactId) {
        const relatedContact = new ZOHOCRMSDK.Record.Record();
        relatedContact.setId(BigInt(relatedContactId));

        record.addKeyValue('Related_Contact', relatedContact);
    }

    return record;
}

/**
 * Creates a search criteria for finding contacts by I_PB field
 * @param i_pb PortaBilling account ID
 * @returns Search criteria string
 */
export function createContactSearchCriteria(i_pb: string): string {
    return `(I_PB:equals:${i_pb})`;
}

/**
 * Creates a search criteria for finding SIM cards by I_SIM_Card field
 * @param i_sim_card SIM card ID
 * @returns Search criteria string
 */
export function createSimCardSearchCriteria(i_sim_card: number): string {
    return `(I_SIM_Card:equals:${i_sim_card})`;
}

/**
 * Extracts contact ID from Zoho CRM response
 * @param response Zoho CRM API response
 * @returns Contact ID or null if not found
 */
export function extractContactId(
    response: ZOHOCRMSDK.APIResponse<any>
): string | null {
    try {
        const responseObject = response.getObject();

        if (responseObject instanceof ZOHOCRMSDK.Record.ResponseWrapper) {
            const records = responseObject.getData();
            if (records && records.length > 0) {
                const record = records[0];
                if (record) {
                    return record.getId()?.toString() || null;
                }
            }
        }

        return null;
    } catch (error) {
        return null;
    }
}

/**
 * Extracts SIM card ID from Zoho CRM response
 * @param response Zoho CRM API response
 * @returns SIM card ID or null if not found
 */
export function extractSimCardId(
    response: ZOHOCRMSDK.APIResponse<any>
): string | null {
    try {
        const responseObject = response.getObject();

        if (responseObject instanceof ZOHOCRMSDK.Record.ResponseWrapper) {
            const records = responseObject.getData();
            if (records && records.length > 0) {
                const record = records[0];
                if (record) {
                    return record.getId()?.toString() || null;
                }
            }
        }

        return null;
    } catch (error) {
        return null;
    }
}

/**
 * Creates a record for unlinking SIM card from contact
 * @param simCardId SIM card ID to unlink
 * @returns Zoho CRM Record object with Related_Contact set to null
 */
export function createUnlinkSimCardRecord(
    simCardId: bigint
): ZOHOCRMSDK.Record.Record {
    const record = new ZOHOCRMSDK.Record.Record();
    record.setId(BigInt(simCardId));
    record.addKeyValue('Related_Contact', null);
    return record;
}

/**
 * Validates that required fields are present for contact creation/update
 * @param accountInfo Account information to validate
 * @returns Array of missing field names
 */
export function validateContactFields(accountInfo: AccountInfo): string[] {
    const missingFields: string[] = [];

    if (!accountInfo.id) {
        missingFields.push('id');
    }

    if (!accountInfo.i_account) {
        missingFields.push('i_account');
    }

    return missingFields;
}

/**
 * Validates that required fields are present for SIM card creation/update
 * @param simInfo SIM information to validate
 * @returns Array of missing field names
 */
export function validateSimCardFields(simInfo: SimInfo): string[] {
    const missingFields: string[] = [];

    if (simInfo.i_sim_card === undefined) {
        missingFields.push('i_sim_card');
    }

    return missingFields;
}
