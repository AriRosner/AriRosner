#!/usr/bin/env python3
"""Writes the body of terms.html, refunds.html and privacy.html from the text below.

Run from the site folder:  python3 tools/policies.py
Each page keeps its own head, header and footer; only the <article> is replaced.
"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
UPDATED = "Last updated January 1, 2027"
MAIL = '<a href="mailto:softwaresav@gmail.com">softwaresav@gmail.com</a>'
REFUNDS = '<a href="refunds.html">Refund and Cancellation Policy</a>'
PRIVACY = '<a href="privacy.html">Privacy Policy</a>'
TERMS = '<a href="terms.html">Terms of Service</a>'


def UL(*items):
    return ("ul", items)


TERMS_PAGE = dict(
    file="terms.html", title="Terms of Service", numbered=True,
    intro="These Terms of Service (the “Terms”) govern all services that AR Coding LLC (“AR Coding”) provides to the person or "
          "organization named in a Quote (“Client”). By accepting a Quote, paying an invoice or instructing AR Coding to begin work, "
          "Client agrees to these Terms.",
    sections=[
        ("agreement", "Definitions and the Agreement", [
            "“Quote” means a written proposal or statement of work issued by AR Coding that sets out the Services, the Deliverables, the fees, the payment schedule and the target delivery date. “Services” means the design, development and related work described in a Quote. “Deliverables” means the software and other materials that a Quote requires AR Coding to deliver. “Client Materials” means all content, data, credentials, software, trademarks and other materials that Client supplies.",
            f"The Quote, these Terms and the {REFUNDS} together form the entire contract between the parties for a project (the “Agreement”). If they conflict, the Quote prevails over these Terms. Nothing in these Terms reduces a refund that is due under the {REFUNDS}.",
            "The Agreement is formed when Client accepts a Quote in writing, pays any amount due under it or instructs AR Coding to begin work, whichever happens first. Acceptance by email is acceptance in writing.",
            "The version of these Terms published on the date of acceptance applies to that project. A later version applies only to Quotes accepted after it is published.",
            "Client represents that it is at least 18 years old and that any individual who accepts a Quote for an organization has authority to bind that organization.",
            "Terms contained in a purchase order, vendor form or procurement portal do not apply unless AR Coding agrees to them in a signed writing.",
        ]),
        ("services", "Services", [
            "AR Coding will perform the Services in a professional manner, using reasonable skill and care.",
            "Each project is a fixed-scope engagement. Work that the Quote does not describe is out of scope. Unless the Quote lists them, out-of-scope work includes hosting, monitoring, maintenance, support, training, content entry, data migration and any feature requested after acceptance.",
            "AR Coding decides the methods, tools, technologies and personnel used to perform the Services and may engage subcontractors. AR Coding remains responsible for work performed by its subcontractors.",
            "Delivery dates are good-faith estimates that depend on Client meeting its obligations under section 5. They are not guarantees, and time is not of the essence.",
            "AR Coding is an independent contractor. Nothing in the Agreement creates an employment, partnership, agency or joint venture relationship. The Services are non-exclusive, and AR Coding may perform similar work for others provided it does not use Client’s Confidential Information to do so.",
        ]),
        ("quotes", "Quotes and Changes", [
            "A Quote remains open for 30 days from its date unless it states otherwise. AR Coding may withdraw a Quote at any time before it is accepted.",
            "A change to the scope requires a written change order that states the adjusted fees and schedule. AR Coding has no obligation to begin changed work until Client accepts the change order in writing.",
            "A Quote is based on the information Client provided before it was issued. If that information proves inaccurate or incomplete, or Client Materials differ materially from what was described, AR Coding may issue a change order. If the parties cannot agree on it, either party may end the project under section 15.",
        ]),
        ("payment", "Fees and Payment", [
            "Client shall pay the fees in US dollars on the dates stated in the Quote. Where the Quote states no date, an invoice is due on receipt.",
            "Payments are processed by Stripe, and card charges appear on statements as ARI ROSNER. Client authorizes each payment individually. AR Coding does not initiate automatic or recurring charges.",
            "Fees do not include taxes. Client is responsible for all sales, use, value-added, withholding and similar taxes arising from the Services, other than taxes on AR Coding’s income.",
            "Client pays third-party costs directly unless the Quote includes them. These costs include hosting, domain names, app store accounts, software licenses and usage fees for APIs and AI models.",
            ("If an amount is not paid when due, AR Coding may do any of the following:", UL(
                "suspend the Services and withhold Deliverables until the amount is paid, in which case every delivery date is extended by at least the length of the delay;",
                "charge interest on the overdue amount at 1.5% per month or the highest rate the law allows, whichever is lower; and",
                "recover its reasonable costs of collection, including attorneys’ fees.")),
            "Client shall not withhold or set off any amount owed to AR Coding. Client agrees to raise any billing question with AR Coding before disputing a charge with a card issuer. The license granted in section 8 is suspended for as long as a chargeback or payment reversal of an amount properly due remains unresolved.",
            f"Refunds are governed by the {REFUNDS}.",
        ]),
        ("client", "Client Responsibilities", [
            "Client shall provide the information, Client Materials, access, decisions and approvals that the project requires, promptly enough to keep to the schedule, and shall name one representative who has authority to give instructions and approvals.",
            f"A delay by Client extends every affected date by at least the length of the delay. If Client does not respond within 30 days after a written request from AR Coding, AR Coding may treat the project as cancelled by Client, and the {REFUNDS} applies.",
            "Client is solely responsible for keeping current backups of its systems and data before and during the project. AR Coding is not liable for any loss of data that a current backup would have prevented.",
            "Client represents and warrants that it owns or has obtained all rights needed in the Client Materials, and that AR Coding’s use of them as the Agreement contemplates will not infringe any right of a third party or violate any law.",
            "Unless the Quote expressly provides for it, Client shall not give AR Coding access to protected health information, full payment card numbers, government identification numbers, information about children under 13 or any other data that is subject to special legal requirements.",
            "Client is responsible for the legal and regulatory compliance of its own business, products and content, including requirements on privacy, consumer protection, accessibility, licensing and any rules specific to its industry. AR Coding does not provide legal, tax, accounting or compliance advice.",
        ]),
        ("delivery", "Delivery and Acceptance", [
            "AR Coding delivers all Deliverables electronically. No physical goods are shipped.",
            "Client shall review each Deliverable within 10 business days after delivery and notify AR Coding in writing of any material failure to conform to the Quote. A Deliverable is accepted when that period ends without such a notice, or when Client first uses the Deliverable in production or with live users, whichever happens first.",
            "If Client gives notice within that period, AR Coding will correct the nonconformity and deliver the Deliverable again, and the review period restarts for the corrected portion.",
        ]),
        ("warranty", "Limited Warranty and Disclaimer", [
            "For 30 days after delivery, AR Coding warrants that each Deliverable will perform materially as the Quote describes. If Client reports a nonconformity in writing within those 30 days, AR Coding will correct it at no charge. If AR Coding cannot correct it within a reasonable time, AR Coding will refund the fees paid for the nonconforming portion. This is Client’s sole and exclusive remedy for a breach of this warranty.",
            "The warranty does not cover a problem caused by a modification made by anyone other than AR Coding, by use contrary to AR Coding’s instructions, by Client Materials, by hardware or third-party services or changes to them, or by any cause outside AR Coding’s reasonable control.",
            "<strong>Except as expressly stated in this section 7, the Services and Deliverables are provided “as is” and “as available”. To the fullest extent the law permits, AR Coding disclaims all other warranties, whether express, implied or statutory, including the implied warranties of merchantability, fitness for a particular purpose, title and non-infringement, and any warranty arising from a course of dealing or usage of trade. AR Coding does not warrant that a Deliverable will be uninterrupted, error-free or secure, that it will be approved by an app store or other third party, or that it will produce any particular revenue, ranking or other business result.</strong>",
        ]),
        ("license", "Intellectual Property and License", [
            "AR Coding owns and retains all right, title and interest in the Deliverables, including source code, designs and documentation, and in the tools, libraries, frameworks, methods and know-how that it brings to or develops during a project. No Deliverable is a work made for hire, and the Agreement assigns no intellectual property right to Client. The fees pay for a license to use the Deliverables. They do not pay for ownership.",
            "Once Client has paid all fees for a project in full, AR Coding grants Client a non-exclusive, non-transferable, perpetual license to use the Deliverables for Client’s own business or personal purposes. Client may make the Deliverables available to its employees, contractors and customers in the ordinary course of that use. No further license fee is payable. Until all fees are paid, Client may use a Deliverable only to evaluate it.",
            ("Except with AR Coding’s prior written consent, Client shall not:", UL(
                "sell, rent, lease, sublicense, distribute or otherwise transfer a Deliverable to any third party;",
                "copy a Deliverable for use in another business or product, or publish it;",
                "modify, translate or create a derivative work of a Deliverable, or decompile, disassemble or reverse engineer it, except to the extent that the law permits this despite a contractual restriction;",
                "remove or alter any copyright or other proprietary notice; or",
                "use a Deliverable to develop a product or service that competes with AR Coding.")),
            "Source code is not a Deliverable unless the Quote says so. If a Quote grants Client broader rights than this section, the Quote prevails.",
            "Client Materials remain the property of Client. Client grants AR Coding a non-exclusive license to use them for the sole purpose of performing the Services. As between the parties, Client owns the data, records and other output that it generates by using the Deliverables.",
            "Open-source and other third-party components are licensed under their own terms, and those terms govern Client’s use of them.",
            "AR Coding may use without restriction any suggestion or feedback that Client gives about the Services. AR Coding may also use its general skills, knowledge and experience, and reuse its own tools and code, in work for others.",
            "If Client breaches this section 8 or fails to pay an amount due, and does not cure within 30 days after written notice, AR Coding may terminate the license. Client shall then stop using the Deliverables and delete every copy.",
            "AR Coding will not identify Client as a client or display Client’s project publicly without Client’s consent.",
        ]),
        ("ai", "Artificial Intelligence and Automation", [
            "A Deliverable may rely on AI models that third parties operate. The output of an AI model is probabilistic. It can be inaccurate, incomplete, outdated or biased, and the same request can produce different results. AR Coding does not warrant the accuracy or reliability of AI output, that the output is original, or that it is free of third-party rights.",
            ("Client shall:", UL(
                "review AI output before relying on it or providing it to anyone else;",
                "decide which data, tools and actions an AI agent or automated workflow may access, and keep in place the human approval steps that the Quote specifies;",
                "not use AI output as the sole basis for a decision that has a legal or similarly significant effect on a person, or that requires the judgment of a licensed professional; and",
                "comply with all laws that apply to its use of AI and automated systems, including any duty to tell people that they are dealing with one.")),
            "Client is solely responsible for decisions made and actions taken on the basis of AI output or an automated workflow. This includes actions that a Deliverable takes automatically within the permissions that Client has configured or approved.",
            "Data that is submitted to an AI feature is sent to the provider of the model and handled under that provider’s terms. The Quote names the provider.",
        ]),
        ("third-party", "Third-Party Services", [
            "Deliverables depend on services that third parties operate, such as hosting, payment processing, email delivery, app stores, APIs and AI models. Each provider’s own terms govern Client’s use of its service, and Client is responsible for the accounts and fees that the service requires.",
            "AR Coding does not control third-party services and is not liable for them. This covers their availability and performance, any change to their prices, features or policies, and their suspension or discontinuation. Work that is needed to adapt a Deliverable to such a change is out of scope and is quoted separately.",
        ]),
        ("confidentiality", "Confidentiality", [
            "Each party shall keep confidential the non-public business, technical and financial information that the other party discloses to it (“Confidential Information”), use it only to perform or receive the Services, and disclose it only to personnel and service providers who need it for that purpose and are bound by obligations at least as protective as this section. AR Coding’s Confidential Information includes its source code, Quotes and pricing.",
            "Confidential Information does not include information that is or becomes public through no fault of the recipient, that the recipient already knew or develops independently, or that the recipient lawfully receives from a third party without restriction. A party may disclose Confidential Information where the law requires it, after giving the other party notice if the law allows.",
            "These obligations continue for three years after the project ends. For a trade secret, including source code, they continue for as long as the information remains a trade secret.",
        ]),
        ("data", "Data Protection and Security", [
            f"AR Coding handles personal information as described in its {PRIVACY}. For personal information held in Client’s systems, Client determines the purposes and means of processing, and AR Coding acts only on Client’s instructions.",
            "AR Coding applies commercially reasonable safeguards to Client Materials during a project. No method of transmission or storage is completely secure, and AR Coding does not guarantee that unauthorized access will never occur.",
            "After delivery, and unless the Quote includes ongoing services, Client is responsible for the operation, security, monitoring, updating and backup of the Deliverables and of the environments in which they run. Client should revoke or rotate every credential that it gave AR Coding once the project ends.",
        ]),
        ("indemnity", "Indemnification", [
            ("Client shall defend, indemnify and hold harmless AR Coding and its members, managers, employees and contractors against any third-party claim, and all resulting damages, liabilities, costs and expenses, including reasonable attorneys’ fees, that arises from:", UL(
                "the Client Materials;",
                "Client’s use of a Deliverable in breach of the Agreement or of any law;",
                "Client’s products, services or business, including its dealings with its own customers and users;",
                "a decision made or action taken on the basis of AI output or an automated workflow; or",
                "a breach of section 5.4, 5.5 or 5.6.")),
            "If a third party claims that a Deliverable infringes its intellectual property rights, AR Coding may at its option obtain the right for Client to continue using the Deliverable, modify or replace the Deliverable, or refund the fees paid for the affected portion. This section states AR Coding’s entire liability and Client’s exclusive remedy for any claim of infringement. It does not apply to Client Materials, to third-party components or to a Deliverable that anyone other than AR Coding has modified.",
            "A party that seeks indemnification shall give prompt written notice of the claim, allow the indemnifying party to control the defense and settlement, and cooperate reasonably at the indemnifying party’s expense.",
        ]),
        ("liability", "Limitation of Liability", [
            "<strong>To the fullest extent the law permits, neither AR Coding nor its members, managers, employees or contractors will be liable for any indirect, incidental, special, consequential, exemplary or punitive damages, or for any loss of profits, revenue, business, goodwill or data, or for the cost of substitute services, however caused and even if advised that such damages were possible.</strong>",
            "<strong>To the fullest extent the law permits, AR Coding’s total liability arising out of or relating to the Agreement will not exceed the fees that Client actually paid to AR Coding for the project that gave rise to the claim.</strong>",
            "These limits apply to every claim, whether it is based on contract, tort (including negligence), strict liability, statute or any other theory, and they apply even if a limited remedy fails of its essential purpose. The fees reflect this allocation of risk, and AR Coding would not enter into the Agreement without it.",
            "Client must bring any claim arising out of or relating to the Agreement within one year after the claim accrues. A claim brought later is barred.",
            "The obligations under the Agreement are those of AR Coding LLC alone. No member, manager, officer, employee or contractor of AR Coding has any personal liability under or in connection with the Agreement.",
            "Nothing in the Agreement limits a liability that the law does not allow to be limited, or removes a right that the law does not allow a consumer to waive.",
        ]),
        ("termination", "Term and Termination", [
            "The Agreement begins on acceptance of the Quote and continues until the Services are complete, unless it is ended earlier under this section.",
            f"Client may cancel a project at any time by written notice. The {REFUNDS} determines what is refunded.",
            ("AR Coding may suspend the Services or end the Agreement by written notice if:", UL(
                "an amount remains unpaid 10 days after AR Coding gives notice that it is overdue;",
                "Client materially breaches the Agreement and does not cure the breach within 15 days after notice;",
                "Client requests work that is unlawful or that section 16 prohibits;",
                "Client or its personnel engage in abusive, threatening or harassing conduct toward AR Coding;",
                "Client becomes insolvent or is the subject of bankruptcy or similar proceedings; or",
                "AR Coding is unable to complete the Services for reasons outside its reasonable control.")),
            f"When the Agreement ends, Client shall pay for all Services performed up to the effective date, AR Coding shall refund any amount prepaid for Services not performed as the {REFUNDS} provides, and the license in section 8 continues only for Deliverables that have been paid for in full.",
            "Sections 4, 5.3 to 5.6, 7.3, 8, 9, 11 and 13 to 18 survive the end of the Agreement, together with any other provision that by its nature is intended to survive.",
        ]),
        ("use", "Acceptable Use", [
            ("AR Coding does not perform Services, and Client shall not use a Deliverable:", UL(
                "for any unlawful, fraudulent or deceptive purpose;",
                "to harass, defame or harm any person;",
                "to gain unauthorized access to any system, account or data;",
                "to infringe or misappropriate the rights of any third party; or",
                "in violation of any export control or economic sanctions law of the United States.")),
            "Client represents that neither it nor its owners are the target of United States sanctions, and that it is not located in a country or territory that is subject to a United States embargo.",
        ]),
        ("disputes", "Disputes and Governing Law", [
            f"Before starting legal proceedings, a party shall give the other party written notice of the dispute, and the parties shall try in good faith to resolve it within 30 days. This does not prevent either party from seeking injunctive relief. Notices to AR Coding go to {MAIL}.",
            "The Agreement is governed by the laws of the State of New York, without regard to its conflict-of-laws rules. The United Nations Convention on Contracts for the International Sale of Goods does not apply.",
            "The state and federal courts located in the State of New York have exclusive jurisdiction over any dispute arising out of or relating to the Agreement, and each party consents to personal jurisdiction and venue in those courts.",
            "<strong>To the fullest extent the law permits, each party waives any right to a trial by jury and any right to bring or take part in a class, collective or representative action in connection with the Agreement.</strong>",
            "A breach of section 8 or section 11 would cause AR Coding harm that money cannot adequately repair. AR Coding may seek injunctive relief for such a breach without posting a bond, in addition to any other remedy.",
            "Nothing in this section affects Client’s right to dispute a charge with its card issuer, or any mandatory consumer protection under the law of the place where Client lives.",
        ]),
        ("general", "General Provisions", [
            "The Agreement is the entire agreement between the parties about its subject matter and replaces every earlier proposal, discussion and understanding. Client has not relied on any statement that is not set out in the Agreement, including descriptions of services on this website.",
            "The Agreement may be amended only in a writing that both parties accept. An exchange of emails that expressly refers to the amendment is sufficient.",
            "Client may not assign or transfer the Agreement without AR Coding’s prior written consent. AR Coding may assign the Agreement to an affiliate or to a successor to all or part of its business.",
            "Neither party is liable for a delay or failure to perform, other than a failure to pay, that results from an event outside its reasonable control. Such events include natural disasters, failures of utilities, the internet or third-party services, cyberattacks, illness or incapacity of key personnel, labor disputes, acts of government, war and epidemics.",
            "If a court holds any provision of the Agreement unenforceable, that provision will be enforced to the greatest extent permitted and the remaining provisions will stay in effect. A failure to enforce a provision is not a waiver of it.",
            f"Notices must be in writing and sent by email, to AR Coding at {MAIL} and to Client at the address on the Quote. A notice is treated as received on the next business day after it is sent.",
            "The Agreement benefits only the parties and the persons that sections 13 and 14 protect. No one else has any right under it.",
            "The Agreement may be accepted and signed electronically. Headings are for convenience only, the word “including” means “including without limitation”, and no provision is to be read against a party because that party drafted it.",
        ]),
        ("contact", "Contact", [
            f"Questions about these Terms may be sent to AR Coding LLC, New York, USA, at {MAIL}.",
        ]),
    ],
)

REFUNDS_PAGE = dict(
    file="refunds.html", title="Refund and Cancellation Policy", numbered=False,
    intro=f"This policy applies to every project purchased from AR Coding LLC (“AR Coding”), including software, AI agents, workflows, integrations, apps and websites. It forms part of the agreement described in the {TERMS}.",
    summary=[
        "A project cancelled before work begins is refunded in full.",
        "A project cancelled after work begins is refunded for the portion of the work not yet performed.",
        "A deliverable that does not match the quote is corrected, or that portion is refunded.",
        "Refund requests are answered by email within 5 business days.",
    ],
    sections=[
        ("before", "Cancellation before work begins", [
            "If you cancel before AR Coding begins work on your project, AR Coding refunds everything you have paid.",
        ]),
        ("after", "Cancellation after work begins", [
            "You may cancel a project at any time. AR Coding refunds the portion of your payment that covers work not yet performed, measured against the scope in your quote.",
            "For example, suppose a quote has four equal parts and all four have been paid for. If two parts are complete when you cancel, the other two are refunded. If a part is half complete, half of that part is refunded.",
            'Work that has been completed is not refunded. You keep a <a href="terms.html#license">license to use</a> the completed work that you have paid for.',
        ]),
        ("problems", "Work that does not match the quote", [
            "If a deliverable is missing something that the quote includes, or does not work as the quote describes, notify AR Coding by email within 30 days of delivery. AR Coding will correct it at no charge. If AR Coding cannot correct it within a reasonable time, AR Coding refunds the fees paid for the portion that does not match.",
        ]),
        ("ended", "Projects ended by AR Coding", [
            f"If AR Coding ends a project for any reason that the {TERMS} permit, or is unable to complete it, AR Coding refunds every amount you have paid for work that has not been performed.",
        ]),
        ("mistakes", "Billing errors", [
            "If you are charged twice or charged an incorrect amount, notify AR Coding and the difference will be refunded in full.",
        ]),
        ("not-refunded", "Amounts that are not refunded", [
            ("The following are not refundable:", UL(
                "completed work that matches the quote; and",
                "amounts paid directly to other companies, such as hosting providers, domain registrars, app stores and AI providers. Their own refund rules apply.")),
        ]),
        ("how", "How to cancel or request a refund", [
            f"Send an email to {MAIL} with your name, the project and the outcome you are requesting.",
            "AR Coding replies within 5 business days with the refund amount and an explanation of how it was calculated.",
            "Refunds are returned to the card or account used for the original payment. Your bank may take a further 5 to 10 business days to show the refund.",
        ]),
        ("disputes", "Payment disputes", [
            "Card payments appear on statements as ARI ROSNER. If you do not recognize a charge or believe that it is incorrect, contact AR Coding first so that it can be investigated promptly. This does not limit your right to dispute a charge with your card issuer.",
        ]),
        ("shipping", "Returns and shipping", [
            "All work is delivered electronically. There is nothing to ship and nothing to return.",
        ]),
        ("rights", "Your legal rights", [
            "The law in some places gives customers additional rights to cancel or to receive a refund. This policy adds to those rights and does not replace them.",
        ]),
        ("contact", "Contact", [
            f"Questions about refunds and cancellations may be sent to {MAIL}.",
        ]),
    ],
)

PRIVACY_PAGE = dict(
    file="privacy.html", title="Privacy Policy", numbered=False,
    intro="This policy explains what information AR Coding LLC (“AR Coding”) collects, how that information is used and the choices available to you. AR Coding is based in New York, USA, and is responsible for the information described here.",
    summary=[
        "This website sets no cookies and uses no advertising or analytics tools.",
        "AR Coding collects only what you send and what a project requires.",
        "Your information is never sold and is never used to train AI models.",
        "Card details are handled by Stripe. AR Coding never receives a full card number.",
    ],
    sections=[
        ("collect", "Information collected", [
            '<strong>When you visit this website.</strong> AR Coding collects nothing. GitHub hosts the website and may log technical details, such as your IP address, to keep it secure. The <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">GitHub privacy statement</a> covers that processing.',
            "<strong>When you make contact.</strong> Your name, your email address and anything else you include in your messages.",
            "<strong>When you commission a project.</strong> Your business details, quotes, project files, feedback and the system access that the work requires.",
            '<strong>When you pay.</strong> Stripe collects your card and billing details. AR Coding receives your name, email address, the amount, the card type and the last four digits of the card. The <a href="https://stripe.com/privacy">Stripe privacy policy</a> explains how Stripe uses your information.',
        ]),
        ("use", "How information is used", [
            ("AR Coding uses your information to:", UL(
                "respond to you and prepare quotes;",
                "perform, deliver and support the work;",
                "take payments and issue refunds;",
                "keep business, tax and legal records; and",
                "prevent fraud and keep accounts and projects secure.")),
            "AR Coding does not send marketing email and does not make automated decisions about you.",
        ]),
        ("project-data", "Data in your systems", [
            "Some projects involve data that belongs to your business, such as customer records, email or documents. That data remains yours. AR Coding uses it only on your instructions and only for your project, and asks for sample data wherever sample data is enough.",
            "If you are a customer of one of AR Coding’s clients, that client decides how your information is used. Please contact the client first.",
        ]),
        ("ai", "AI services", [
            "Where software uses AI, the information it works on is sent to the company that operates the AI model. The quote for the project names that company, so that you know before you agree. That company’s terms and privacy policy apply to what it receives.",
            "AR Coding does not use your information, or your customers’ information, to train AI models.",
        ]),
        ("share", "Who receives information", [
            ("AR Coding shares information only with:", UL(
                "Google, which provides its email;",
                "Stripe, which processes payments and refunds;",
                "GitHub, which hosts this website and project code;",
                "the hosting, AI and other services that your own project uses;",
                "professional advisers, such as accountants and lawyers, where necessary; and",
                "public authorities, where the law requires it.")),
            "AR Coding does not sell your information or share it for advertising.",
        ]),
        ("keep", "Retention", [
            ("AR Coding keeps information for the following periods:", UL(
                "messages that do not lead to a project, until they are no longer needed to respond to you;",
                "project files and messages, for the length of the project and afterward for as long as they are needed to support the work or resolve a dispute;",
                "your customers’ data and access to your systems, until the project no longer needs them, after which AR Coding deletes its copies and stops using the access; and",
                "quotes, invoices and payment records, for as long as tax and business law requires.")),
        ]),
        ("security", "Security", [
            "AR Coding uses encrypted connections, limits access to what a project needs and leaves card details with Stripe. No system is completely secure. If a breach affects your information, AR Coding will notify you as the law requires.",
        ]),
        ("rights", "Your choices and rights", [
            f"Wherever you live, you may email {MAIL} to see, correct, delete or receive a copy of the information held about you, or to object to how it is used. There is no charge, and you will not be treated differently for asking. AR Coding may need to confirm your identity first and replies within 30 days.",
            "Some records, such as invoices, must be kept where the law requires it. If you are not satisfied with the response, you may complain to the privacy regulator where you live.",
        ]),
        ("legal", "United Kingdom and Europe", [
            "AR Coding uses your information because it is needed to perform a contract with you or to prepare a quote that you requested, because the law requires it, or because AR Coding has a legitimate interest in operating and protecting its business. AR Coding operates in the United States, and your information is handled there.",
        ]),
        ("tracking", "Cookies and tracking", [
            "This website sets no cookies and uses no analytics or advertising tools. Because it does not track you, it behaves the same way whether or not your browser sends a Do Not Track or Global Privacy Control signal.",
            "The home page keeps a single entry in your browser’s session storage so that its opening animation plays only once per visit. The entry contains no personal information, is never sent anywhere and is removed when you close the tab.",
            "Websites that this website links to have their own policies.",
        ]),
        ("children", "Children", [
            "AR Coding’s services are intended for adults. AR Coding does not knowingly collect information from anyone under 18. If you believe that a child has provided information, email AR Coding and it will be deleted.",
        ]),
        ("changes", "Changes to this policy", [
            "When this policy changes, AR Coding updates this page and the date at the top. If a change affects how information that you have already provided is used, AR Coding will email you first.",
        ]),
        ("contact", "Contact", [
            f"Questions about privacy may be sent to {MAIL}.",
        ]),
    ],
)


def render(page):
    out = [f'<div class="opening"><h1>{page["title"]}</h1>', f'<p class="date">{UPDATED}</p>', f'<p class="intro">{page["intro"]}</p></div>']
    if page.get("summary"):
        items = "".join(f"<li>{s}</li>" for s in page["summary"])
        out.append(f'<div class="short"><h2>Summary</h2><ul>{items}</ul><p>This summary is provided for convenience. The full text below governs.</p></div>')
    numbered = page["numbered"]
    links = "".join(f'<li><a href="#{i}">{t}</a></li>' for i, t, _ in page["sections"])
    out.append(f'<div class="body"><nav aria-label="On this page"><h2>On this page</h2><ol>{links}</ol></nav>')
    out.append('<div class="text">')
    for n, (ident, title, clauses) in enumerate(page["sections"], 1):
        head = f'<span class="n">{n}.</span>{title}' if numbered else title
        out.append(f'<section id="{ident}"><h2>{head}</h2>')
        for k, clause in enumerate(clauses, 1):
            text, extra = clause if isinstance(clause, tuple) else (clause, None)
            mark = f'<span class="n">{n}.{k}</span>' if numbered and len(clauses) > 1 else ""
            out.append(f"<p>{mark}{text}</p>")
            if extra:
                out.append("<ul>" + "".join(f"<li>{i}</li>" for i in extra[1]) + "</ul>")
        out.append("</section>")
    out.append("</div></div>")
    return "\n".join(out) + "\n"


for page in (TERMS_PAGE, REFUNDS_PAGE, PRIVACY_PAGE):
    path = ROOT / page["file"]
    html = path.read_text()
    a = html.index('<article class="policy">') + len('<article class="policy">')
    b = html.index("</article>")
    html = html[:a] + "\n" + render(page) + html[b:]
    title = page["title"]
    html = re.sub(r"<title>.*?</title>", f"<title>{title} | AR Coding</title>", html)
    html = re.sub(r'(<meta property="og:title" content=")[^"]*', rf"\g<1>{title} | AR Coding", html)
    path.write_text(html)
    print(page["file"], len(html))
