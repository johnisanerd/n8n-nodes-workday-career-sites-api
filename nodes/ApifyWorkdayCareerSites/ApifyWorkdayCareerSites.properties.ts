import { IExecuteFunctions, INodeProperties } from 'n8n-workflow';

/**
 * Build the Apify Actor input from node parameters.
 * Only the real Actor inputs are sent; the Output / Fields parameters shape the
 * data we return, they are not part of the Actor input.
 */
export function buildActorInput(
	context: IExecuteFunctions,
	itemIndex: number,
	defaultInput: Record<string, any>,
): Record<string, any> {
	const input: Record<string, any> = { ...defaultInput };

	const companies = (context.getNodeParameter('companies', itemIndex, []) as string[]) ?? [];
	const discoverAll = context.getNodeParameter('discoverAll', itemIndex, false) as boolean;
	const verifyLive = context.getNodeParameter('verifyLive', itemIndex, true) as boolean;
	const includeInactive = context.getNodeParameter('includeInactive', itemIndex, false) as boolean;

	const cleanedCompanies = companies.map((c) => (c ?? '').trim()).filter((c) => c.length > 0);
	input.companies = cleanedCompanies;
	input.discoverAll = discoverAll;
	input.verifyLive = verifyLive;
	input.includeInactive = includeInactive;

	if (discoverAll) {
		input.maxResults = context.getNodeParameter('maxResults', itemIndex, 100);
		input.crawlDepth = context.getNodeParameter('crawlDepth', itemIndex, 2);
	}

	return input;
}

const resourceProperties: INodeProperties[] = [
	{
		displayName: 'Resource',
		name: 'resource',
		type: 'options',
		noDataExpression: true,
		options: [
			{
				name: 'Career Site',
				value: 'careerSite',
			},
		],
		default: 'careerSite',
	},
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: {
			show: {
				resource: ['careerSite'],
			},
		},
		options: [
			{
				name: 'Find',
				value: 'find',
				action: 'Find the career sites for one or more companies',
				description:
					'Find every Workday career site a company runs, or enumerate companies in bulk, one item per site',
			},
		],
		default: 'find',
	},
];

const actorProperties: INodeProperties[] = [
	{
		displayName: 'Companies',
		name: 'companies',
		type: 'string',
		typeOptions: { multipleValues: true, multipleValueButtonText: 'Add Company' },
		default: [],
		placeholder: 'nvidia',
		description:
			'One or more company names or domains to resolve, for example nvidia or cadence.com. Each returns every Workday career site it runs. Leave empty and turn on Discover All to enumerate in bulk.',
		displayOptions: { show: { resource: ['careerSite'], operation: ['find'] } },
	},
	{
		displayName: 'Discover All Companies',
		name: 'discoverAll',
		type: 'boolean',
		default: false,
		description:
			'Whether to enumerate companies using Workday in bulk from a public web index instead of resolving a named list',
		displayOptions: { show: { resource: ['careerSite'], operation: ['find'] } },
	},
	{
		displayName: 'Verify Sites Are Live',
		name: 'verifyLive',
		type: 'boolean',
		default: true,
		description:
			'Whether to check each career site and record its live open-role count. Leave on for clean data.',
		displayOptions: { show: { resource: ['careerSite'], operation: ['find'] } },
	},
	{
		displayName: 'Include Unverified Sites',
		name: 'includeInactive',
		type: 'boolean',
		default: false,
		description:
			'Whether to also return career sites that failed verification, marked dead or no_slug',
		displayOptions: { show: { resource: ['careerSite'], operation: ['find'] } },
	},
	{
		displayName: 'Maximum Results',
		name: 'maxResults',
		type: 'number',
		default: 100,
		typeOptions: { minValue: 1, maxValue: 5000 },
		description:
			'Cap on companies processed in Discover All mode. One company can host several sites, so rows returned is usually higher. Bounds cost.',
		displayOptions: {
			show: { resource: ['careerSite'], operation: ['find'], discoverAll: [true] },
		},
	},
	{
		displayName: 'Index Depth',
		name: 'crawlDepth',
		type: 'number',
		default: 2,
		typeOptions: { minValue: 1, maxValue: 8 },
		description:
			'How many index snapshots to combine in Discover All mode. Higher finds more companies at the cost of a longer run. Most runs need 1 or 2.',
		displayOptions: {
			show: { resource: ['careerSite'], operation: ['find'], discoverAll: [true] },
		},
	},
];

const outputProperties: INodeProperties[] = [
	{
		displayName: 'Output',
		name: 'output',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['careerSite'], operation: ['find'] } },
		options: [
			{
				name: 'Raw',
				value: 'raw',
				description: 'Return every field the API produces for each career site',
			},
			{
				name: 'Selected Fields',
				value: 'selected',
				description: 'Choose exactly which fields to return',
			},
			{
				name: 'Simplified',
				value: 'simplified',
				description: 'Return a compact set of the most useful career-site fields',
			},
		],
		default: 'simplified',
		description: 'How much data to return for each career site',
	},
	{
		displayName: 'Fields to Include',
		name: 'fields',
		type: 'multiOptions',
		displayOptions: {
			show: { resource: ['careerSite'], operation: ['find'], output: ['selected'] },
		},
		options: [
			{ name: 'Careers URL', value: 'careersUrl' },
			{ name: 'Company Name', value: 'companyName' },
			{ name: 'Datacenter', value: 'datacenter' },
			{ name: 'Discovered At', value: 'discoveredAt' },
			{ name: 'Host Kind', value: 'hostKind' },
			{ name: 'Jobs API URL', value: 'apiUrl' },
			{ name: 'Open Jobs', value: 'totalJobs' },
			{ name: 'Result Type', value: 'resultType' },
			{ name: 'Site Slug', value: 'siteSlug' },
			{ name: 'Slug Source', value: 'slugSource' },
			{ name: 'Status', value: 'status' },
			{ name: 'Tenant', value: 'tenant' },
		],
		default: ['tenant', 'siteSlug', 'careersUrl', 'apiUrl', 'totalJobs'],
		description: 'Which fields to return when Output is set to Selected Fields',
	},
];

const authenticationProperties: INodeProperties[] = [
	{
		displayName: 'Authentication',
		name: 'authentication',
		type: 'options',
		options: [
			{
				name: 'API Key',
				value: 'apifyApi',
			},
			{
				name: 'OAuth2',
				value: 'apifyOAuth2Api',
			},
		],
		default: 'apifyApi',
		description: 'Choose which authentication method to use',
	},
];

export const properties: INodeProperties[] = [
	...resourceProperties,
	...actorProperties,
	...outputProperties,
	...authenticationProperties,
];
