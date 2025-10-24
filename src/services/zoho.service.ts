import { ZOHOCRMSDK } from '../config';
import { NSPSEvent, AccountInfo, SimInfo } from '../models/nsps.model';
import { 
  mapAccountInfoToContact, 
  mapSimInfoToSimCard, 
  createUnlinkSimCardRecord,
  validateContactFields,
  validateSimCardFields,
  createContactSearchCriteria,
  createSimCardSearchCriteria
} from '../utils/mapper';
import { logZohoOperation, logError } from '../services/logger.service';

/**
 * Zoho CRM service for handling all CRM operations
 * Provides methods for contact and SIM card management
 */
export class ZohoService {
  private readonly CONTACTS_MODULE = 'Contacts';
  private readonly SIM_CARDS_MODULE = 'SIM_Cards';

  /**
   * Find contact by I_PB field
   * @param i_pb PortaBilling account ID
   * @returns Contact ID if found, null otherwise
   */
  async findContactByIPB(i_pb: string): Promise<string | null> {
    try {
      logZohoOperation('search', this.CONTACTS_MODULE, undefined, { searchField: 'I_PB', searchValue: i_pb });
      
      const criteria = createContactSearchCriteria(i_pb);

      const recordOperations = new ZOHOCRMSDK.Record.RecordOperations(this.CONTACTS_MODULE);
      const request  = new ZOHOCRMSDK.ParameterMap();

      request.add(ZOHOCRMSDK.Record.SearchRecordsParam.CRITERIA, criteria) 
      
      const response = await recordOperations.searchRecords(request, new ZOHOCRMSDK.HeaderMap());

      if (response && response.getStatusCode() === 200) {
        const responseObject = response.getObject();

        if (responseObject instanceof ZOHOCRMSDK.Record.ResponseWrapper) {
          const records = responseObject.getData();

          if (records.length > 0) {
            const record = records[0]!;
            const contactId = record.getId().toString();
            logZohoOperation('search', this.CONTACTS_MODULE, contactId, { found: true });
            return contactId;
          } else {
            logZohoOperation('search', this.CONTACTS_MODULE, undefined, { found: false });
            return null;
          }
        }
      }
      logZohoOperation('search', this.CONTACTS_MODULE, undefined, { found: false, note: 'Search not implemented yet' });
      return null;
    } catch (error) {
      logError(error as Error, { operation: 'findContactByIPB', i_pb });
      throw error;
    }
  }

  /**
   * Find SIM card by I_SIM_Card field
   * @param i_sim_card SIM card ID
   * @returns SIM card ID if found, null otherwise
   */
  async findSimCardByISimCard(i_sim_card: number): Promise<string | null> {
    try {
      logZohoOperation('search', this.SIM_CARDS_MODULE, undefined, { searchField: 'I_SIM_Card', searchValue: i_sim_card });

      const criteria = createSimCardSearchCriteria(i_sim_card);
      
      const recordOperations = new ZOHOCRMSDK.Record.RecordOperations(this.SIM_CARDS_MODULE);
      const request  = new ZOHOCRMSDK.ParameterMap();

      request.add(ZOHOCRMSDK.Record.SearchRecordsParam.CRITERIA, criteria) 
      
      const response = await recordOperations.searchRecords(request, new ZOHOCRMSDK.HeaderMap());

      if (response && response.getStatusCode() === 200) {
        const responseObject = response.getObject();

        if (responseObject instanceof ZOHOCRMSDK.Record.ResponseWrapper) {
          const records = responseObject.getData();

          if (records.length > 0) {
            const record = records[0]!;
            const simCardId = record.getId().toString();
            logZohoOperation('search', this.SIM_CARDS_MODULE, simCardId, { found: true });
            return simCardId
          } else {
            logZohoOperation('search', this.SIM_CARDS_MODULE, undefined, { found: false });
            return null;
          }
        }
      }

      logZohoOperation('search', this.SIM_CARDS_MODULE, undefined, { found: false, note: 'Search not implemented yet' });
      return null;
    } catch (error) {
      logError(error as Error, { operation: 'findSimCardByISimCard', i_sim_card });
      throw error;
    }
  }

  /**
   * Create new contact record
   * @param accountInfo Account information
   * @returns Created contact ID
   */
  async createContact(accountInfo: AccountInfo): Promise<string> {
    try {
      const missingFields = validateContactFields(accountInfo);
      if (missingFields.length > 0) {
        throw new Error(`Missing required fields for contact: ${missingFields.join(', ')}`);
      }

      logZohoOperation('create', this.CONTACTS_MODULE, undefined, { i_pb: accountInfo.id });
      
      const recordOperations = new ZOHOCRMSDK.Record.RecordOperations(this.CONTACTS_MODULE);
      const request = new ZOHOCRMSDK.Record.BodyWrapper();
      
      const record = mapAccountInfoToContact(accountInfo);
      
      request.setData([record]);
      
      const response = await recordOperations.createRecords(request, new ZOHOCRMSDK.HeaderMap());
      
      if (response && response.getStatusCode() === 201) {
        const responseObject = response.getObject();
        if (responseObject instanceof ZOHOCRMSDK.Record.ActionWrapper) {
          const actionResponses = responseObject.getData();
          if (actionResponses.length > 0) {
            const actionResponse = actionResponses[0];
            if (actionResponse instanceof ZOHOCRMSDK.Record.SuccessResponse) {
              const details = actionResponse.getDetails();
              const contactId = details.get('id').toString();
              logZohoOperation('create', this.CONTACTS_MODULE, contactId, { success: true });
              return contactId;
            }
          }
        }
      }
      
      throw new Error('Failed to create contact');
    } catch (error) {
      logError(error as Error, { operation: 'createContact', accountInfo });
      throw error;
    }
  }

  /**
   * Update existing contact record
   * @param contactId Contact ID to update
   * @param accountInfo Account information
   */
  async updateContact(contactId: string, accountInfo: AccountInfo): Promise<void> {
    try {
      logZohoOperation('update', this.CONTACTS_MODULE, contactId, { i_pb: accountInfo.id });
      
      const recordOperations = new ZOHOCRMSDK.Record.RecordOperations(this.CONTACTS_MODULE);
      const request = new ZOHOCRMSDK.Record.BodyWrapper();
      
      const record = mapAccountInfoToContact(accountInfo);
      record.setId(BigInt(contactId));
      request.setData([record]);
      
      const response = await recordOperations.updateRecords(request, new ZOHOCRMSDK.HeaderMap());
      
      if (response && response.getStatusCode() === 200) {
        logZohoOperation('update', this.CONTACTS_MODULE, contactId.toString(), { success: true });
      } else {
        throw new Error(`Failed to update contact: ${response.getStatusCode()}`);
      }
    } catch (error) {
      logError(error as Error, { operation: 'updateContact', contactId, accountInfo });
      throw error;
    }
  }

  /**
   * Create new SIM card record
   * @param simInfo SIM information
   * @param relatedContactId Optional related contact ID
   * @returns Created SIM card ID
   */
  async createSimCard(simInfo: SimInfo, relatedContactId?: string): Promise<string> {
    try {
      const missingFields = validateSimCardFields(simInfo);
      if (missingFields.length > 0) {
        throw new Error(`Missing required fields for SIM card: ${missingFields.join(', ')}`);
      }

      logZohoOperation('create', this.SIM_CARDS_MODULE, undefined, { i_sim_card: simInfo.i_sim_card, relatedContactId });
      
      const recordOperations = new ZOHOCRMSDK.Record.RecordOperations(this.SIM_CARDS_MODULE);
      const request = new ZOHOCRMSDK.Record.BodyWrapper();
      
      const record = mapSimInfoToSimCard(simInfo, relatedContactId);
      request.setData([record]);
      
      const response = await recordOperations.createRecords(request, new ZOHOCRMSDK.HeaderMap());
      
      if (response && response.getStatusCode() === 201) {
        const responseObject = response.getObject();
        if (responseObject instanceof ZOHOCRMSDK.Record.ActionWrapper) {
          const actionResponses = responseObject.getData();
          if (actionResponses.length > 0) {
            const actionResponse = actionResponses[0];
            if (actionResponse instanceof ZOHOCRMSDK.Record.SuccessResponse) {
              const details = actionResponse.getDetails();
              const simCardId = details.get('id');
              logZohoOperation('create', this.SIM_CARDS_MODULE, simCardId.toString(), { success: true });
              return simCardId;
            }
          }
        }
      }
      
      throw new Error('Failed to create SIM card');
    } catch (error) {
      logError(error as Error, { operation: 'createSimCard', simInfo, relatedContactId });
      throw error;
    }
  }

  /**
   * Update existing SIM card record
   * @param simCardId SIM card ID to update
   * @param simInfo SIM information
   * @param relatedContactId Optional related contact ID
   */
  async updateSimCard(simCardId: string, simInfo: SimInfo, relatedContactId?: string | null): Promise<void> {
    try {
      logZohoOperation('update', this.SIM_CARDS_MODULE, simCardId, { i_sim_card: simInfo.i_sim_card, relatedContactId });
      
      const recordOperations = new ZOHOCRMSDK.Record.RecordOperations(this.SIM_CARDS_MODULE);
      const request = new ZOHOCRMSDK.Record.BodyWrapper();
      
      const record = mapSimInfoToSimCard(simInfo, relatedContactId);
      record.setId(BigInt(simCardId));
      request.setData([record]);
      
      const response = await recordOperations.updateRecords(request, new ZOHOCRMSDK.HeaderMap());
      
      if (response && response.getStatusCode() === 200) {
        logZohoOperation('update', this.SIM_CARDS_MODULE, simCardId.toString(), { success: true });
      } else {
        throw new Error(`Failed to update SIM card: ${response?.getStatusCode()}`);
      }
    } catch (error) {
      logError(error as Error, { operation: 'updateSimCard', simCardId, simInfo, relatedContactId });
      throw error;
    }
  }

  /**
   * Unlink SIM card from contact by setting Related_Contact to null
   * @param simCardId SIM card ID to unlink
   */
  async unlinkSimCard(simCardId: string): Promise<void> {
    try {
      logZohoOperation('unlink', this.SIM_CARDS_MODULE, simCardId.toString());

      const recordOperations = new ZOHOCRMSDK.Record.RecordOperations(this.SIM_CARDS_MODULE);
      const request = new ZOHOCRMSDK.Record.BodyWrapper();
      
      const record = createUnlinkSimCardRecord(BigInt(simCardId));
      request.setData([record]);
      
      const response = await recordOperations.updateRecords(request, new ZOHOCRMSDK.HeaderMap());
      
      if (response && response.getStatusCode() === 200) {
        logZohoOperation('unlink', this.SIM_CARDS_MODULE, simCardId.toString(), { success: true });
      } else {
        throw new Error(`Failed to unlink SIM card: ${response?.getStatusCode()}`);
      }
    } catch (error) {
      logError(error as Error, { operation: 'unlinkSimCard', simCardId });
      throw error;
    }
  }

  /**
   * Handle SIM/Updated event
   * @param event NSPS event data
   */
  async handleSimUpdated(event: NSPSEvent): Promise<void> {
    try {
      const { account_info, sim_info } = event.pb_data;
      
      if (!account_info || !sim_info) {
        throw new Error('Missing required data for SIM/Updated event');
      }

      // Find or create contact
      let contactId = await this.findContactByIPB(account_info.id!);

      if (!contactId) {
        contactId = await this.createContact(account_info);
      } else {
        await this.updateContact(contactId, account_info);
      }

      // Find or create SIM card
      const simCardId = await this.findSimCardByISimCard(sim_info.i_sim_card!);
      
      if (!simCardId) {
        await this.createSimCard(sim_info, contactId);
      } else {
        await this.updateSimCard(simCardId, sim_info, contactId);
      }
    } catch (error) {
      logError(error as Error, { operation: 'handleSimUpdated', event });
      throw error;
    }
  }

  /**
   * Handle SIM/Created event
   * @param event NSPS event data
   */
  async handleSimCreated(event: NSPSEvent): Promise<void> {
    try {
      const { account_info, sim_info } = event.pb_data;
      
      if (!account_info || !sim_info) {
        throw new Error('Missing required data for SIM/Created event');
      }

      // Find or create contact
      let contactId = await this.findContactByIPB(account_info.id);
      
      if (!contactId) {
        contactId = await this.createContact(account_info);
      } else {
        await this.updateContact(contactId, account_info);
      }

      // Find or create SIM card
      const simCardId = await this.findSimCardByISimCard(sim_info.i_sim_card!);
      
      if (!simCardId) {
        await this.createSimCard(sim_info, contactId);
      } else {
        await this.updateSimCard(simCardId, sim_info, contactId);
      }
    } catch (error) {
      logError(error as Error, { operation: 'handleSimCreated', event });
      throw error;
    }
  }

  /**
   * Handle SIM/Deleted event
   * @param event NSPS event data
   */
  async handleSimDeleted(event: NSPSEvent): Promise<void> {
    try {
      const { account_info, sim_info } = event.pb_data;
      
      if (!account_info) {
        throw new Error('Missing required data for SIM/Deleted event');
      }

      // Find or create contact
      let contactId = await this.findContactByIPB(account_info.id);
      if (!contactId) {
        contactId = await this.createContact(account_info);
      } else {
        await this.updateContact(contactId, account_info);
      }

      // If SIM info exists, unlink the SIM card
      if (sim_info?.i_sim_card) {
        const simCardId = await this.findSimCardByISimCard(sim_info.i_sim_card);
        if (simCardId) {
          await this.updateSimCard(simCardId, sim_info, null);
        } else {
          // Create SIM card without linking to contact
          await this.createSimCard(sim_info);
        }
      }
    } catch (error) {
      logError(error as Error, { operation: 'handleSimDeleted', event });
      throw error;
    }
  }

  /**
   * Handle SIM/Replaced event
   * @param event NSPS event data
   */
  async handleSimReplaced(event: NSPSEvent): Promise<void> {
    try {
      const { account_info, sim_info, prev_sim_info } = event.pb_data;
      
      if (!account_info || !sim_info) {
        throw new Error('Missing required data for SIM/Replaced event');
      }

      // Find or create contact
      let contactId = await this.findContactByIPB(account_info.id!);
      if (!contactId) {
        contactId = await this.createContact(account_info);
      } else {
        await this.updateContact(contactId, account_info);
      }

      // Handle old SIM card (prev_sim_info)
      if (prev_sim_info?.i_sim_card) {
        const oldSimCardId = await this.findSimCardByISimCard(prev_sim_info.i_sim_card);
        if (oldSimCardId) {
          await this.unlinkSimCard(oldSimCardId);
        } else {
          // Create old SIM card without linking to contact
          await this.createSimCard(prev_sim_info);
        }
      }

      // Handle new SIM card (sim_info)
      const newSimCardId = await this.findSimCardByISimCard(sim_info.i_sim_card!);
      if (!newSimCardId) {
        await this.createSimCard(sim_info, contactId);
      } else {
        await this.updateSimCard(newSimCardId, sim_info, contactId);
      }
    } catch (error) {
      logError(error as Error, { operation: 'handleSimReplaced', event });
      throw error;
    }
  }
}

// Export singleton instance
export const zohoService = new ZohoService();
