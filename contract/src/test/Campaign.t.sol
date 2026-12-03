// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {Campaign} from "../Campaign.sol";
import {RequestVote} from "../models/CampaignTypes.sol";


contract CampaignTest is Test{
    Campaign private campaign;
    address private manager;
    address private donorOne;
    address private donorTwo;
    address private nonDonor;
    address private recipient;

    uint256 private constant MINIMUM_CONTRIBUTION = 0.001 ether;
    uint256 private constant FUNDING_GOAL = 0.003 ether;
    uint256 private constant VALID_CONTRIBUTION = MINIMUM_CONTRIBUTION + 1 wei;
    string private constant DUMMY_DESCRIPTION = "Concreting the surface";
    
    //Sets initial state
    //Forge calls setUp before every test. 
    function setUp() public{

        //Sets up default addresses
        manager = makeAddr("manager");
        donorOne = makeAddr("donorOne");
        donorTwo = makeAddr("donorTwo");
        nonDonor = makeAddr("nonDonor");
        recipient = makeAddr("recipient");

        campaign = new Campaign(MINIMUM_CONTRIBUTION, FUNDING_GOAL, manager);

        //Sets balance to specific user
        vm.deal(donorOne, 10 ether); 
        vm.deal(donorTwo, 10 ether);
        vm.deal(nonDonor, 10 ether);
    }
    function test_ConstructorSetsManager() public view{
        assertEq(campaign.manager(), manager);
    }
    function test_ConstructorSetsMinimumContribution() public view{
        assertEq(campaign.minimumContribution(), MINIMUM_CONTRIBUTION);
    }
    function test_ContributionBelowMinimumReverts() public{
        uint256 invalidContribution = MINIMUM_CONTRIBUTION - 1 wei;


        //Next call must fail
        vm.expectRevert("Donation is below minimum");
        //Sets msg.sender == donorOne
        vm.prank(donorOne);
        campaign.contribute{
            value : invalidContribution
        }();
    }
    function test_ManagerCannotDonateOrGainVotingRightsOnOwnCampaign() public {
        vm.deal(manager, 1 ether);
        vm.expectRevert("Manager cannot donate to own campaign");
        vm.prank(manager);
        campaign.contribute{value: VALID_CONTRIBUTION}();

        assertEq(address(campaign).balance, 0);
        assertEq(campaign.donatorsCount(), 0);
        assertFalse(campaign.donators(manager));
        assertEq(campaign.donatorTotalContribution(manager), 0);

        vm.prank(manager);
        campaign.createRequest(DUMMY_DESCRIPTION, VALID_CONTRIBUTION, recipient);
        assertEq(campaign.requestCount(), 1);

        vm.expectRevert("Only donators can vote");
        vm.prank(manager);
        campaign.approveRequest(0);
        assertFalse(campaign.hasApproved(0, manager));
    }

    function test_ManagerCanDonateAndVoteOnAnotherCampaign() public {
        Campaign other = new Campaign(MINIMUM_CONTRIBUTION, FUNDING_GOAL, donorOne);
        vm.deal(manager, 1 ether);

        vm.prank(manager);
        other.contribute{value: VALID_CONTRIBUTION}();

        vm.prank(donorOne);
        other.createRequest(DUMMY_DESCRIPTION, VALID_CONTRIBUTION, recipient);

        vm.prank(manager);
        other.approveRequest(0);

        assertEq(other.donatorsCount(), 1);
        assertTrue(other.hasApproved(0, manager));

        vm.prank(donorOne);
        other.finalizeRequest(0);
        assertEq(address(other).balance, 0);
    }

    function test_ExactlyHalfCannotFundRequestEvenWhenOtherDonorAbstains() public {
        vm.prank(donorOne);
        campaign.contribute{value: VALID_CONTRIBUTION}();
        vm.prank(donorTwo);
        campaign.contribute{value: VALID_CONTRIBUTION}();

        vm.prank(manager);
        campaign.createRequest(DUMMY_DESCRIPTION, VALID_CONTRIBUTION, recipient);

        vm.prank(donorOne);
        campaign.approveRequest(0);
        assertEq(campaign.requiredApprovals(), 2);

        vm.prank(manager);
        vm.expectRevert("Not enough approvals");
        campaign.finalizeRequest(0);

        vm.prank(donorTwo);
        campaign.approveRequest(0);

        vm.prank(donorOne);
        vm.expectRevert("Only manager can perform this action");
        campaign.finalizeRequest(0);

        vm.prank(manager);
        campaign.finalizeRequest(0);
        assertEq(recipient.balance, VALID_CONTRIBUTION);
        assertEq(address(campaign).balance, VALID_CONTRIBUTION);
    }

    function test_OneForAndOneAgainstNeedsThirdDonorToVoteFor() public {
        vm.prank(donorOne);
        campaign.contribute{value: VALID_CONTRIBUTION}();
        vm.prank(donorTwo);
        campaign.contribute{value: VALID_CONTRIBUTION}();
        vm.prank(nonDonor);
        campaign.contribute{value: VALID_CONTRIBUTION}();
        assertEq(campaign.requiredApprovals(), 2);

        vm.startPrank(manager);
        campaign.createRequest(DUMMY_DESCRIPTION, VALID_CONTRIBUTION, recipient);
        campaign.createRequest("Second request", VALID_CONTRIBUTION, recipient);
        vm.stopPrank();

        vm.prank(donorOne);
        campaign.voteOnRequest(0, true);
        vm.prank(donorTwo);
        campaign.voteOnRequest(0, false);

        assertEq(uint8(campaign.voteOf(0, donorOne)), uint8(RequestVote.For));
        assertEq(uint8(campaign.voteOf(0, donorTwo)), uint8(RequestVote.Against));
        assertEq(campaign.rejectionCount(0), 1);
        assertFalse(campaign.hasApproved(0, donorTwo));
        assertEq(uint8(campaign.voteOf(1, donorTwo)), uint8(RequestVote.Uncast));
        assertEq(campaign.rejectionCount(1), 0);

        vm.prank(donorTwo);
        vm.expectRevert("Already voted on this request");
        campaign.approveRequest(0);

        vm.prank(manager);
        vm.expectRevert("Not enough approvals");
        campaign.finalizeRequest(0);

        vm.prank(donorTwo);
        campaign.voteOnRequest(1, true);
        vm.prank(nonDonor);
        campaign.voteOnRequest(0, true);

        vm.startPrank(manager);
        campaign.finalizeRequest(0);
        vm.expectRevert("Not enough approvals");
        campaign.finalizeRequest(1);
        vm.stopPrank();

        assertEq(recipient.balance, VALID_CONTRIBUTION);
    }

    function test_ZeroDonorsCannotApprovePayout() public {
        vm.deal(address(campaign), VALID_CONTRIBUTION);
        vm.startPrank(manager);
        campaign.createRequest(DUMMY_DESCRIPTION, VALID_CONTRIBUTION, recipient);
        vm.expectRevert("Not enough approvals");
        campaign.finalizeRequest(0);
        vm.stopPrank();
    }

    function test_ValidContributionSucceedes() public{
        vm.prank(donorOne);
        campaign.contribute{
            value: VALID_CONTRIBUTION
        }();

        assertTrue(campaign.donators(donorOne));

        assertEq(campaign.donatorTotalContribution(donorOne), VALID_CONTRIBUTION);

        assertEq(address(campaign).balance, VALID_CONTRIBUTION);
    
    }

    function test_ManagerCanCreateRequest() public {
        vm.prank(manager);

        campaign.createRequest(
            DUMMY_DESCRIPTION,
            VALID_CONTRIBUTION,
            recipient
        );

        (string memory description,
        uint256 value,
        address requestRecipient,
        bool complete,
        uint256 approvalCount ) = campaign.requests(0);

        assertEq(description, DUMMY_DESCRIPTION);
        assertEq(value, VALID_CONTRIBUTION);
        assertEq(requestRecipient, recipient);
        assertFalse(complete);
        assertEq(approvalCount, 0);
    }
    function test_NonManagerCannotCreateRequest() public{
        vm.expectRevert();

        vm.prank(donorOne);

        campaign.createRequest("Cannot succeed", VALID_CONTRIBUTION, donorOne);
    }
    function test_DonorCanApproveRequest() public{
        vm.prank(donorOne);
        campaign.contribute{
            value: VALID_CONTRIBUTION
        }();
        vm.prank(manager);
        campaign.createRequest(DUMMY_DESCRIPTION, VALID_CONTRIBUTION, recipient);

        vm.prank(donorOne);
        campaign.approveRequest(0);
        (
            ,
            ,
            ,
            ,
            uint256 approvalCount
        ) = campaign.requests(0);

        assertEq(approvalCount, 1);
    }

    function test_DonorCannotApproveSameRequestTwice() public{
        vm.prank(donorOne);
        campaign.contribute{
            value: VALID_CONTRIBUTION
        }();

        vm.prank(manager);
        campaign.createRequest(DUMMY_DESCRIPTION, VALID_CONTRIBUTION, recipient);

        vm.prank(donorOne);
        campaign.approveRequest(0);
        vm.expectRevert();
        vm.prank(donorOne);
        campaign.approveRequest(0);
    }
    function test_TwoDonorsCanApproveRequest() public{
        vm.prank(donorOne);
        campaign.contribute{
            value: VALID_CONTRIBUTION
        }();

        vm.prank(donorTwo);
        campaign.contribute{
            value: VALID_CONTRIBUTION
        }();

        vm.prank(manager);
        campaign.createRequest(
            "Kupovina klupa",
            1 ether,
            recipient
        );

        vm.prank(donorOne);
        campaign.approveRequest(0);

        vm.prank(donorTwo);
        campaign.approveRequest(0);

        (
            ,
            ,
            ,
            ,
            uint256 approvalCount
        ) = campaign.requests(0);

        assertEq(approvalCount, 2);
    }




}
