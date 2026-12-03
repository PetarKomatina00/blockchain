// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import {CampaignRequest, RequestVote} from "./models/CampaignTypes.sol";


contract Campaign{

    CampaignRequest[] public requests;
    address public manager;
    uint public minimumContribution;
    uint256 public fundingGoal;
    mapping(address => uint256) public donatorTotalContribution;
    mapping(address => bool) public donators;
    uint256 public donatorsCount;
    bool public completed;
    mapping(uint256 => uint256) public rejectionCount;

    modifier restricted(){
        require(msg.sender == manager, "Only manager can perform this action");
        _;
    }
    constructor(uint minContribution, uint256 goal, address campaignManager){
        manager = campaignManager;
        minimumContribution = minContribution;
        fundingGoal = goal;
    }

    function contribute() public payable{
        require(!completed, "Campaign is completed");
        require(msg.sender != manager, "Manager cannot donate to own campaign");
        require(msg.value >= minimumContribution, "Donation is below minimum");
        
        if(!donators[msg.sender]){
            donators[msg.sender] = true;
            donatorsCount++;
        }
        donatorTotalContribution[msg.sender] += msg.value;
    }
    function requiredApprovals() public view returns (uint256) {
        return donatorsCount / 2 + 1;
    }

    function requestCount() external view returns (uint256) {
        return requests.length;
    }

    function hasApproved(uint256 index, address account) external view returns (bool) {
        return voteOf(index, account) == RequestVote.For;
    }

    function voteOf(uint256 index, address account) public view returns (RequestVote) {
        return requests[index].votes[account];
    }

    function createRequest(string memory description, uint value, address recipient) public restricted{
        require(bytes(description).length > 0, "Description is required");
        require(value > 0, "Value must be greater than zero");
        require(recipient != address(0), "Invalid recipient");
        requests.push();

        CampaignRequest storage newRequest = requests[requests.length - 1];
        newRequest.description = description;
        newRequest.value = value;
        newRequest.recipient = recipient;
        newRequest.complete = false;
        newRequest.approvalCount = 0;
    }
    function approveRequest(uint index) public {
        voteOnRequest(index, true);
    }

    function voteOnRequest(uint256 index, bool support) public {
        require(donators[msg.sender], "Only donators can vote");
        require(index < requests.length, "Request does not exist");

        CampaignRequest storage request = requests[index];
        require(!request.complete, "Request is already complete");
        require(request.votes[msg.sender] == RequestVote.Uncast, "Already voted on this request");

        if (support) {
            request.votes[msg.sender] = RequestVote.For;
            request.approvalCount++;
        } else {
            request.votes[msg.sender] = RequestVote.Against;
            rejectionCount[index]++;
        }
    }
    function finalizeRequest(uint index) public restricted{
        require(index < requests.length, "Request does not exist");

        CampaignRequest storage request = requests[index];
        require(!request.complete, "Request is already complete");
        require(
            request.approvalCount >= requiredApprovals(),
            "Not enough approvals"
        );
        require(address(this).balance >= request.value, "Insufficient campaign balance");

        request.complete = true;

        (bool sucesses, ) = request.recipient.call{
            value: request.value
        }("");

        require(sucesses, "Transfer failed");

        //Potreban event
    }
    function completeCampaign() public restricted {
        require(address(this).balance == 0, "Campaign still has funds");
        completed = true;
    }
}
